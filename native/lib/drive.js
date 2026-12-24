const Pipe = require('bare-pipe')
const tcp = require('bare-tcp')
const fs = require('bare-fs')

// Windows has no Unix sockets on disk, only named pipes.
const PATH = Bare.platform === 'win32' ? '\\\\.\\pipe\\bare-doctor' : '/tmp/bare-doctor.sock'
const PORT = 9222

const DESKTOP = ['linux', 'darwin', 'win32']

exports.listen = (window) => {
  // Loopback only: reachable off-device through a bridge
  // (none on desktop, adb forward on Android, iproxy on iOS).
  const server = tcp.createServer(connection)
  server.listen(PORT, '127.0.0.1')
  console.log(`drive listening on 127.0.0.1:${PORT}`)

  if (DESKTOP.includes(Bare.platform)) {
    // A previous run may have left its socket behind.
    try {
      fs.unlinkSync(PATH)
    } catch {}

    Pipe.createServer(connection).listen(PATH)
    console.log(`drive listening on ${PATH}`)
  }

  return server

  function connection(socket) {
    let buffer = ''

    // A client that drops mid-reply must not take the app down.
    socket.on('error', () => {})

    socket.on('data', (data) => {
      buffer += Buffer.from(data).toString()

      let eol
      while ((eol = buffer.indexOf('\n')) !== -1) {
        const line = buffer.slice(0, eol).trim()
        buffer = buffer.slice(eol + 1)

        if (line) dispatch(line, socket)
      }
    })
  }

  function dispatch(line, socket) {
    const space = line.indexOf(' ')
    const name = space === -1 ? line : line.slice(0, space)
    const arg = space === -1 ? '' : line.slice(space + 1)

    try {
      const out = run(name, arg)
      socket.write(out === undefined ? 'ok\n' : `${out}\n`)
    } catch (err) {
      socket.write(`error: ${err.message}\n`)
    }
  }

  function run(name, arg) {
    const root = window.contentView

    if (root === null) throw new Error('nothing rendered')

    switch (name) {
      case 'tap':
        return tap(root, arg)
      case 'type':
        return type(root, arg)
      case 'texts':
        return texts(root)
      default:
        throw new Error(`unknown command: ${name}`)
    }
  }
}

function* walk(node) {
  yield node

  for (const child of node.children) yield* walk(child)
}

function* leaves(root) {
  for (const node of walk(root)) {
    const text = node.text

    if (typeof text !== 'string') continue

    // Fragments repeat their parent's text.
    if (node.parent !== null && typeof node.parent.text === 'string') continue

    yield { node, text: text.trim() }
  }
}

// A press is the same pair of events the platform gesture emits, delivered to
// the nearest ancestor that listens, with coordinates inside its box.
function tap(root, label) {
  const wanted = label.toLowerCase()
  let target = null

  for (const { node, text } of leaves(root)) {
    if (text.toLowerCase() === wanted) {
      target = node
      break
    }

    if (target === null && text.toLowerCase().includes(wanted)) target = node
  }

  if (target === null) throw new Error(`no text: ${label}`)

  let node = target
  while (node !== null && node.listenerCount('pointerdown') === 0) node = node.parent

  if (node === null) throw new Error(`not pressable: ${label}`)

  const event = { x: 1, y: 1, button: 0, pointerId: 0, pointerType: 'mouse' }

  node.emit('pointerdown', event)
  node.emit('pointerup', event)
}

function type(root, text) {
  for (const node of walk(root)) {
    if (typeof node.value !== 'string') continue

    node.value = text
    node.emit('change', text)
    return
  }

  throw new Error('no text input')
}

function texts(root) {
  const lines = []

  for (const { text } of leaves(root)) {
    if (text !== '') lines.push(text)
  }

  return lines.join('\n')
}
