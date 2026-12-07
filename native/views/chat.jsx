const { useEffect, useLayoutEffect, useRef, useState } = require('react')
const { Pressable, ScrollView, Text, TextInput, View, Keyboard } = require('bark')
const styles = require('./chat.style')

module.exports = function chat(onSend) {
  const store = createStore(onSend)

  return { add: store.add, ui: <Chat store={store} /> }
}

function createStore(onSend) {
  const messages = []
  const listeners = new Set()
  let id = 0

  const add = (text, mine = false) => {
    messages.push({ id: id++, text, mine })

    const snapshot = messages.slice()

    for (const listener of listeners) listener(snapshot)
  }

  const snapshot = () => messages.slice()

  const subscribe = (listener) => {
    listeners.add(listener)

    return () => {
      listeners.delete(listener)
    }
  }

  const send = (text) => {
    text = text.trim()

    if (text === '') return

    add(text, true)
    onSend(text)
  }

  return { add, send, snapshot, subscribe }
}

function Chat({ store }) {
  const [messages, setMessages] = useState(() => store.snapshot())
  const [draft, setDraft] = useState('')
  const ref = useRef(null)

  useEffect(() => store.subscribe(setMessages), [store])

  useLayoutEffect(() => {
    if (ref.current) ref.current.contentOffset = { y: Number.MAX_SAFE_INTEGER }
  }, [messages])

  const send = () => {
    store.send(draft)
    setDraft('')
    Keyboard.dismiss()
  }

  return (
    <View style={styles.chat} onPointerUp={() => Keyboard.dismiss()}>
      <View style={styles.messages}>
        <ScrollView ref={ref} contentStyle={styles.content}>
          {messages.map((message) => (
            <View key={message.id} style={[styles.message, message.mine && styles.mine]}>
              <Text style={styles.text}>{message.text}</Text>
            </View>
          ))}
        </ScrollView>
      </View>

      <View style={styles.composer}>
        <TextInput
          style={styles.input}
          value={draft}
          placeholder='Message'
          returnKeyType='send'
          onChange={setDraft}
          onSubmit={send}
        />
        <Pressable style={styles.send} onPress={send}>
          <Text style={styles.sendLabel}>Send</Text>
        </Pressable>
      </View>
    </View>
  )
}
