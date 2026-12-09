const { useEffect, useState } = require('react')
const { Pressable, ScrollView, Text, TextInput, View } = require('bark')
const theme = require('../ui/theme')
const peersView = require('./peers.jsx')
const styles = require('./beacon.style')

const BUSY = {
  looking: 'Reading the radio...',
  reading: 'Cloning over the DHT...',
  writing: 'Writing into the radio...',
  pairing: 'Pairing - type the PIN shown on the radio'
}

module.exports = function beacon(controls) {
  const store = createStore(controls)

  return {
    ui: <Beacon store={store} />,
    reset: store.reset,
    update: store.update,
    connected: store.connected,
    slot: store.slot,
    blocks: store.blocks,
    busy: store.busy,
    peers: store.peers,
    serving: store.serving,
    error: store.error,
    close: store.close
  }
}

function createStore(controls) {
  const listeners = new Set()
  let list = null
  let state = {
    screen: 'scan',
    panel: null,
    used: false,
    rows: null,
    connected: null,
    slot: undefined,
    blocks: null,
    busy: null,
    peers: 0,
    serving: null,
    error: null
  }

  let closed = false

  const set = (next) => {
    if (closed) return

    state = next

    for (const listener of listeners) listener(state)
  }

  // peers.jsx keeps its rows in a Map with no clear, so a rescan takes a fresh
  // list, the way the old screen dropped its radios.
  const reset = () => {
    list = peersView((id) => {
      if (state.busy !== null) return

      controls.look(id)
    })

    set({
      ...state,
      screen: 'scan',
      panel: null,
      used: false,
      rows: list.ui,
      connected: null,
      slot: undefined,
      blocks: null
    })
  }

  reset()

  const update = (id, name, rssi) => list.update(id, name, rssi)

  const connected = (name) => set({ ...state, connected: name, error: null })

  const slot = (value) =>
    set({
      ...state,
      screen: value === null ? 'empty' : 'slot',
      slot: value,
      panel: null,
      used: false
    })

  const blocks = (value) => set({ ...state, blocks: value })

  const busy = (what) => set({ ...state, busy: what })

  const peers = (count) => set({ ...state, peers: count })

  const serving = (count) => set({ ...state, serving: count })

  const error = (message) => set({ ...state, error: message })

  const tap = (fn) => () => {
    if (state.busy !== null) return

    fn()
  }

  const scan = tap(controls.scan)

  const read = tap(controls.read)

  const use = () => set({ ...state, panel: null, used: true })

  const open = (panel) => set({ ...state, panel, used: false })

  const submit = (text) => {
    const line = text.trim()

    if (line === '' || state.busy !== null) return false

    if (state.panel === 'append') controls.append(line)
    else controls.replace(line)

    set({ ...state, panel: null, used: false })

    return true
  }

  // Late teardown events must not render into a window the runtime is freeing.
  const close = () => {
    closed = true
    listeners.clear()
  }

  const snapshot = () => state

  const subscribe = (listener) => {
    listeners.add(listener)

    return () => {
      listeners.delete(listener)
    }
  }

  return {
    reset,
    update,
    connected,
    slot,
    blocks,
    busy,
    peers,
    serving,
    error,
    scan,
    read,
    use,
    open,
    submit,
    close,
    snapshot,
    subscribe
  }
}

function Beacon({ store }) {
  const [state, setState] = useState(() => store.snapshot())
  const [draft, setDraft] = useState('')

  useEffect(() => store.subscribe(setState), [store])

  const busy = state.busy
  const held = busy === 'looking' || busy === 'writing' || busy === 'pairing'

  const submit = () => {
    if (store.submit(draft)) setDraft('')
  }

  return (
    <ScrollView style={styles.beacon} contentStyle={styles.content}>
      <Text style={styles.status}>
        {busy === null ? state.connected || 'Nothing selected' : BUSY[busy]}
      </Text>
      <Text style={styles.detail}>
        {`${held ? 'holding the radio' : 'radio free'} - ${state.peers} DHT ${
          state.peers === 1 ? 'peer' : 'peers'
        }`}
      </Text>
      {state.serving !== null && (
        <Text style={styles.serving}>
          {`still serving ${state.serving} blocks - keep this screen open`}
        </Text>
      )}
      {state.error !== null && <Text style={styles.error}>{state.error}</Text>}

      {state.screen === 'scan' && (
        <View style={styles.card}>
          <Row>
            <Button label='Scan for radios' onPress={store.scan} busy={busy} />
          </Row>
          {state.rows}
        </View>
      )}

      {state.screen === 'empty' && (
        <View style={styles.card}>
          <Text style={styles.label}>
            This radio is empty. Put a core on it and the next phone to walk up reads it.
          </Text>
          <Row>
            <Button label='Put a core on it' onPress={() => store.open('replace')} busy={busy} />
          </Row>
        </View>
      )}

      {state.screen === 'slot' && (
        <View style={styles.card}>
          <Text style={styles.label}>
            {`${state.slot.mine ? 'your core' : "someone else's core"} - ${state.slot.blocks} blocks`}
          </Text>
          <Text style={styles.key}>{state.slot.key}</Text>

          {!state.used && (
            <Row>
              {state.slot.mine ? (
                <Button label='Use the core' onPress={store.use} busy={busy} />
              ) : (
                <Button label='Read' onPress={store.read} busy={busy} />
              )}
              <Button
                label='Replace the core'
                danger
                onPress={() => store.open('replace')}
                busy={busy}
              />
            </Row>
          )}

          {state.used && (
            <Row>
              <Button label='Read' onPress={store.read} busy={busy} />
              <Button label='Add a block' onPress={() => store.open('append')} busy={busy} />
            </Row>
          )}

          {state.blocks !== null &&
            state.blocks.map((block, i) => (
              <Text key={i} style={styles.block}>
                {`${i}: ${block}`}
              </Text>
            ))}
        </View>
      )}

      {state.panel !== null && (
        <View style={styles.card}>
          <Text style={styles.label}>
            {state.panel === 'append'
              ? 'Adds one block to the core already on this radio. The key does not change.'
              : 'Creates a brand new core and writes its key into the radio. Whatever is there now becomes unreachable from it.'}
          </Text>
          <View style={styles.inputRow}>
            <TextInput
              style={styles.input}
              value={draft}
              placeholder='Text for the block'
              placeholderTextColor={theme.muted}
              returnKeyType='send'
              onChange={setDraft}
              onSubmit={submit}
            />
            <Pressable style={styles.write} onPress={submit}>
              <Text style={styles.writeLabel}>{state.panel === 'append' ? 'Add' : 'Write'}</Text>
            </Pressable>
          </View>
        </View>
      )}

      {state.screen !== 'scan' && (
        <Pressable style={styles.back} onPress={store.scan}>
          <Text style={styles.backLabel}>back to the radios</Text>
        </Pressable>
      )}
    </ScrollView>
  )
}

function Row({ children }) {
  return <View style={styles.row}>{children}</View>
}

function Button({ label, onPress, busy, danger }) {
  return (
    <Pressable
      style={[styles.button, danger && styles.danger, busy && styles.disabled]}
      onPress={() => {
        if (busy) return

        onPress()
      }}
    >
      <Text style={styles.buttonLabel}>{label}</Text>
    </Pressable>
  )
}
