const { useEffect, useState } = require('react')
const { Pressable, Text, View } = require('bark')
const styles = require('./peers.style')

module.exports = function peers(onSelect) {
  const store = createStore(onSelect)

  return { update: store.update, remove: store.remove, ui: <Peers store={store} /> }
}

function createStore(onSelect) {
  const rows = new Map()
  const listeners = new Set()

  const update = (id, name, rssi) => {
    rows.set(id, { id, name, rssi })

    publish()
  }

  const remove = (id) => {
    if (rows.delete(id)) publish()
  }

  const publish = () => {
    const snapshot = [...rows.values()]

    for (const listener of listeners) listener(snapshot)
  }

  const snapshot = () => [...rows.values()]

  const subscribe = (listener) => {
    listeners.add(listener)

    return () => {
      listeners.delete(listener)
    }
  }

  const select = (id) => onSelect(id)

  return { update, remove, snapshot, subscribe, select }
}

function Peers({ store }) {
  const [rows, setRows] = useState(() => store.snapshot())

  useEffect(() => store.subscribe(setRows), [store])

  if (rows.length === 0) return <Text style={styles.empty}>No peer yet</Text>

  return (
    <View style={styles.peers}>
      {rows.map((row) => (
        <Pressable key={row.id} style={styles.peer} onPress={() => store.select(row.id)}>
          <Text style={styles.name}>{row.name}</Text>
          <Text style={styles.rssi}>{row.rssi} dBm</Text>
        </Pressable>
      ))}
    </View>
  )
}
