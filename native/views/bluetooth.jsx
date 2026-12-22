const { useEffect, useState } = require('react')
const chat = require('./chat.jsx')
const peers = require('./peers.jsx')

module.exports = function bluetooth(onSelect, onSend) {
  const peersView = peers(onSelect)
  const chatView = chat(onSend)
  const store = createStore()

  return {
    update: peersView.update,
    remove: peersView.remove,
    chat: chatView.add,
    show: store.show,
    ui: <Bluetooth chat={chatView.ui} peers={peersView.ui} store={store} />
  }
}

function createStore() {
  const listeners = new Set()
  let screen = 'peers'

  const show = (next) => {
    screen = next

    for (const listener of listeners) listener(screen)
  }

  const snapshot = () => screen

  const subscribe = (listener) => {
    listeners.add(listener)

    return () => {
      listeners.delete(listener)
    }
  }

  return { show, snapshot, subscribe }
}

function Bluetooth({ chat, peers, store }) {
  const [screen, setScreen] = useState(() => store.snapshot())

  useEffect(() => store.subscribe(setScreen), [store])

  return screen === 'chat' ? chat : peers
}
