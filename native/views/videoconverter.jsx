const { useEffect, useState } = require('react')
const { Pressable, Text, View, WebView } = require('bark')
const styles = require('./videoconverter.style')

const BLANK = '<!doctype html><html><body style="margin:0;background:#000"></body></html>'

module.exports = function videoconverter(onRestart) {
  const store = createStore(onRestart)

  return {
    ui: <VideoConverter store={store} />,
    url: store.url,
    status: store.status,
    blank: store.blank
  }
}

function createStore(onRestart) {
  const listeners = new Set()
  let state = { url: null, status: 'idle' }

  const set = (next) => {
    state = next

    for (const listener of listeners) listener(state)
  }

  const url = (value) => set({ ...state, url: value })

  const status = (value) => set({ ...state, status: value })

  const snapshot = () => state

  const player = { current: null }

  // Unloading the document is what stops playback: a WKWebView keeps playing
  // when it is only removed from its superview, as it is on unmount.
  const blank = () => {
    if (player.current !== null) player.current.html = BLANK
  }

  const subscribe = (listener) => {
    listeners.add(listener)

    return () => {
      listeners.delete(listener)
    }
  }

  return { url, status, snapshot, subscribe, player, blank, restart: onRestart }
}

function VideoConverter({ store }) {
  const [state, setState] = useState(() => store.snapshot())

  useEffect(() => store.subscribe(setState), [store])

  if (Bare.platform !== 'ios' && Bare.platform !== 'darwin') {
    return <Text style={styles.notice}>VideoConverter is only available on iOS and macOS</Text>
  }

  return (
    <View style={styles.videoconverter}>
      {state.url === null ? null : (
        <WebView ref={store.player} style={styles.player} html={page(state.url)} />
      )}
      <View style={styles.footer}>
        <Text style={styles.status}>{state.status}</Text>
        <Pressable style={styles.restart} onPress={store.restart}>
          <Text style={styles.restartLabel}>Restart</Text>
        </Pressable>
      </View>
    </View>
  )
}

// A minimal dark page around the HLS stream. WKWebView plays it through the
// video element on tap, possibly going fullscreen.
function page(url) {
  return (
    '<!doctype html><html><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1"></head>' +
    '<body style="margin:0;background:#000">' +
    '<video controls playsinline webkit-playsinline ' +
    'style="width:100%;height:100%;background:#000" src="' +
    url +
    '"></video></body></html>'
  )
}
