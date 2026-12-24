const { Duplex } = require('streamx')

// A notification carries at most the ATT MTU less 3 bytes, and every link
// starts at an MTU of 23.
const CHUNK = 20

// A byte stream over one characteristic, for the platforms without L2CAP
// channels: the central writes to it, the server notifies on it.

exports.central = function central(peripheral, characteristic) {
  let written = null

  const stream = new Duplex({
    write(data, cb) {
      const chunks = split(data)

      next()

      // One write in flight: Apple does not queue them.
      function next() {
        if (chunks.length === 0) return cb(null)

        written = next
        peripheral.write(characteristic, chunks.shift(), true)
      }
    }
  })

  peripheral.on('write', (wrote) => {
    if (wrote !== characteristic || written === null) return

    const next = written
    written = null
    next()
  })

  peripheral.on('notify', (notified, data) => {
    if (notified === characteristic) stream.push(Buffer.from(data))
  })

  peripheral.on('disconnect', () => stream.destroy())

  peripheral.subscribe(characteristic)

  return stream
}

exports.server = function server(server, characteristic) {
  let sent = null

  const stream = new Duplex({
    write(data, cb) {
      const chunks = split(data)

      next()

      function next() {
        if (chunks.length === 0) return cb(null)

        // Android takes one notification at a time, and Apple refuses one
        // while its queue is full; both say when the next may go.
        if (!server.updateValue(characteristic, chunks[0])) {
          sent = next
          return
        }

        chunks.shift()

        if (Bare.platform === 'android') sent = next
        else next()
      }
    }
  })

  server.on('notifySent', resume)
  server.on('readyToUpdate', resume)

  server.on('writeRequest', (requests) => {
    for (const request of requests) {
      if (!same(request.characteristicUuid, characteristic.uuid)) continue

      stream.push(Buffer.from(request.data))
      server.respondToRequest(request, 0)
    }
  })

  return stream

  function resume() {
    if (sent === null) return

    const next = sent
    sent = null
    next()
  }
}

function split(data) {
  const chunks = []

  for (let i = 0; i < data.byteLength; i += CHUNK) chunks.push(data.subarray(i, i + CHUNK))

  return chunks
}

function same(a, b) {
  return String(a).toLowerCase().replaceAll('-', '') === String(b).toLowerCase().replaceAll('-', '')
}
