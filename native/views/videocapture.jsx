const { useEffect, useState } = require('react')
const { Image, Pressable, Text, View } = require('bark')
const styles = require('./videocapture.style')

module.exports = function videocapture(onToggle) {
  const store = createStore(onToggle)

  return { preview: store.preview, ui: <VideoCapture store={store} /> }
}

function createStore(onToggle) {
  const listeners = new Set()
  let frame = null

  const preview = (path, width, height) => {
    frame = { path, width, height }

    for (const listener of listeners) listener(frame)
  }

  const snapshot = () => frame

  const subscribe = (listener) => {
    listeners.add(listener)

    return () => {
      listeners.delete(listener)
    }
  }

  const toggle = () => onToggle()

  return { preview, snapshot, subscribe, toggle }
}

function VideoCapture({ store }) {
  const [frame, setFrame] = useState(() => store.snapshot())
  const [downscaled, setDownscaled] = useState(false)

  useEffect(() => store.subscribe(setFrame), [store])

  const toggle = () => {
    store.toggle()
    setDownscaled(!downscaled)
  }

  return (
    <View style={styles.capture}>
      {frame === null ? (
        <View style={styles.waiting}>
          <Text style={styles.empty}>Waiting for frames...</Text>
        </View>
      ) : (
        <Image
          style={[styles.preview, { aspectRatio: frame.width / frame.height }]}
          source={frame.path}
        />
      )}
      <View style={styles.controls}>
        <Pressable style={styles.toggle} onPress={toggle}>
          <Text style={styles.toggleLabel}>{downscaled ? 'Upscale' : 'Downscale'}</Text>
        </Pressable>
        {frame !== null && <Text style={styles.size}>{`${frame.width}x${frame.height}`}</Text>}
      </View>
    </View>
  )
}
