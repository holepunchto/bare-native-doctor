const { useEffect, useState } = require('react')
const { Pressable, ScrollView, Text, View } = require('bark')
const styles = require('./lwp3.style')

const LED_COLORS = [
  { name: 'blue', hex: '#3b82f6' },
  { name: 'green', hex: '#22c55e' },
  { name: 'yellow', hex: '#eab308' },
  { name: 'purple', hex: '#a855f7' },
  { name: 'red', hex: '#ef4444' },
  { name: 'white', hex: '#f9fafb' }
]

const SPEEDS = [0, 25, 50, 75, 100]
const DEFAULT_SPEED = 50

const LABELS = {
  idle: 'Not connected',
  scanning: 'Press the green button on the hub...',
  pairing: 'Pairing - type the PIN shown on the hub',
  calibrating: 'Calibrating steering...',
  ready: 'Ready'
}

module.exports = function lwp3(controls) {
  const store = createStore(controls)

  return {
    ui: <LWP3 store={store} />,
    status: store.status,
    connected: store.connected,
    battery: store.battery,
    error: store.error,
    close: store.close
  }
}

function createStore(controls) {
  const listeners = new Set()
  let state = { status: 'idle', name: null, battery: null, error: null }

  let closed = false

  const set = (next) => {
    if (closed) return

    state = next

    for (const listener of listeners) listener(state)
  }

  const status = (value) =>
    value === 'idle'
      ? set({ status: value, name: null, battery: null, error: state.error })
      : set({ ...state, status: value })

  const connected = (name) => set({ ...state, name, error: null })

  const battery = (level) => set({ ...state, battery: level })

  const error = (message) => set({ ...state, error: message })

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

  return { status, connected, battery, error, close, snapshot, subscribe, ...controls }
}

function LWP3({ store }) {
  const [state, setState] = useState(() => store.snapshot())
  const [speed, setSpeed] = useState(DEFAULT_SPEED)

  useEffect(() => store.subscribe(setState), [store])

  // bark's Pressable has no disabled prop, so a disabled control drops the
  // press instead of forwarding it.
  const ready = state.status === 'ready'

  const changeSpeed = (value) => {
    if (value === speed) return

    setSpeed(value)
    store.speed(value)
  }

  return (
    <ScrollView style={styles.lwp3} contentStyle={styles.content}>
      <Text style={styles.status}>{LABELS[state.status]}</Text>
      {state.name !== null && <Text style={styles.detail}>hub: {state.name}</Text>}
      {state.battery !== null && <Text style={styles.detail}>battery {state.battery}%</Text>}
      {state.error !== null && <Text style={styles.error}>{state.error}</Text>}

      {state.status === 'idle' && (
        <Pressable style={styles.connect} onPress={store.connect}>
          <Text style={styles.connectLabel}>Connect to hub</Text>
        </Pressable>
      )}

      <View style={styles.speeds}>
        {SPEEDS.map((value) => (
          <Pressable
            key={value}
            style={[styles.pill, value === speed && styles.pillSelected]}
            onPress={() => changeSpeed(value)}
          >
            <Text style={[styles.pillLabel, value === speed && styles.pillLabelSelected]}>
              {value}%
            </Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.pad}>
        <View style={styles.padRow}>
          <PadButton label='FWD' disabled={!ready} onPress={store.forward} />
        </View>
        <View style={styles.padRow}>
          <PadButton label='LEFT' disabled={!ready} onPress={store.left} />
          <PadButton label='STOP' stop disabled={!ready} onPress={store.stop} />
          <PadButton label='RIGHT' disabled={!ready} onPress={store.right} />
        </View>
        <View style={styles.padRow}>
          <PadButton label='REV' disabled={!ready} onPress={store.backward} />
        </View>
      </View>

      <View style={styles.dots}>
        {LED_COLORS.map((color) => (
          <Pressable
            key={color.name}
            style={[styles.dot, { backgroundColor: color.hex }, !ready && styles.disabled]}
            onPress={ready ? () => store.led(color.name) : undefined}
          />
        ))}
      </View>

      <Pressable
        style={[styles.off, !ready && styles.disabled]}
        onPress={ready ? store.off : undefined}
      >
        <Text style={styles.offLabel}>power off hub</Text>
      </Pressable>
    </ScrollView>
  )
}

function PadButton({ label, disabled, stop, onPress }) {
  return (
    <Pressable
      style={[styles.padButton, stop && styles.padStop, disabled && styles.disabled]}
      onPress={disabled ? undefined : onPress}
    >
      <Text style={styles.padLabel}>{label}</Text>
    </Pressable>
  )
}
