const { Central, Characteristic, Server, Service } = require('bare-bluetooth')
const FramedStream = require('framed-stream')
const gatt = require('../lib/gatt-channel')
const viewFactory = require('../views/bluetooth.jsx')

const SERVICE_UUID = 'B4A3C8A7-0000-1000-8000-00805F9B34FB'
const PSM_UUID = 'B4A3C8A7-0003-1000-8000-00805F9B34FB'
const CHAT_UUID = 'B4A3C8A7-0004-1000-8000-00805F9B34FB'

// Windows has no L2CAP channels, so a link with it chats over CHAT_UUID.
const L2CAP = Bare.platform !== 'win32'
const STALE = 10000

// A peer is dropped unless it is seen again within STALE, so the scan must
// report every advert. Apple reports each peer once unless asked otherwise.
const scanOptions = {
  android: { scanMode: Central.SCAN_MODE_LOW_LATENCY },
  ios: { allowDuplicates: true },
  darwin: { allowDuplicates: true }
}[Bare.platform]

module.exports = {
  name: 'Bluetooth',
  options: ['scan', 'advertise'],
  run(log, option) {
    return option === 'scan' ? scan(log) : advertise(log)
  }
}

function scan(log) {
  const central = new Central()

  let stream = null

  const peers = viewFactory(pick, (text) => {
    if (stream) stream.write(Buffer.from(text))
  })

  let found = 0
  let adverts = 0
  let scanning = false
  let channel = null
  let retrying = null
  let refreshed = false
  let tried = null

  const seen = new Map()
  const lastSeen = new Map()

  central.on('stateChange', (state) => {
    log(`state ${state}`)
    if (state === 'poweredOn') {
      try {
        start()
      } catch (err) {
        log(`error ${err.message}`)
      }
    }
  })

  central.on('discover', (peer) => {
    adverts++

    const name = peer.name || named(peer) || 'unknown'

    if (!seen.has(peer.id)) found++

    seen.set(peer.id, peer)
    lastSeen.set(peer.id, Date.now())

    peers.update(peer.id, name, peer.rssi)

    log.stats({ peers: found, adverts })

    if (retrying === peer.id) {
      retrying = null
      connect(peer.id)
    }
  })

  central.on('remove', (peer) => forget(peer.id))

  central.on('connect', (peripheral) => {
    tried = null
    log('connected')

    let chat

    peripheral.on('servicesDiscover', (services) => {
      const service = services.find((service) => same(service.uuid, SERVICE_UUID))

      if (service === undefined) return refresh(peripheral)

      peripheral.discoverCharacteristics(service, [PSM_UUID, CHAT_UUID])
    })

    peripheral.on('characteristicsDiscover', (service, characteristics) => {
      const psm = characteristics.find((char) => same(char.uuid, PSM_UUID))

      if (psm === undefined) return log('psm characteristic not found')

      chat = characteristics.find((char) => same(char.uuid, CHAT_UUID))

      peripheral.read(psm)
    })

    // Android reports an empty read as null, Apple as an empty buffer.
    peripheral.on('read', (characteristic, data) => {
      const psm = data === null ? 0 : Number(Buffer.from(data).toString())

      if (psm && L2CAP) {
        log(`opening channel psm ${psm}`)
        return peripheral.openL2CAPChannel(psm)
      }

      if (chat === undefined) return log('no psm published yet')

      channel = gatt.central(peripheral, chat)
      log('gatt channel open')
      peers.show('chat')
      stream = talk(log, channel, peers)
    })

    peripheral.on('error', (err) => log(`error ${err.code || ''} ${err.message}`))

    peripheral.on('channelOpen', (opened) => {
      channel = opened
      log('channel open')
      peers.show('chat')
      stream = talk(log, opened, peers)
    })

    peripheral.discoverServices([SERVICE_UUID])
  })

  central.on('error', (err) => {
    log(`error ${err.code || ''} ${err.message}`)

    if (err.code === 'CONNECTION_FAILED' && tried !== null) {
      const peer = seen.get(tried)
      tried = null
      if (peer !== undefined && central.removeDevice !== undefined) central.removeDevice(peer)
    }

    if (err.code === 'CONNECTION_FAILED' || err.code === 'DISCONNECT') return start()
    if (err.message.startsWith('Unknown peripheral')) return start()
  })

  const sweeper = setInterval(() => {
    if (!scanning) return

    const cutoff = Date.now() - STALE

    for (const [id, at] of lastSeen) {
      if (at < cutoff) forget(id)
    }
  }, STALE / 2)

  start()

  const stop = () => {
    clearInterval(sweeper)
    if (stream) stream.end()
    if (channel) channel.end()
    central.stopScan()
    central.destroy()
  }

  Bare.on('exit', stop)

  return { stop, ui: peers.ui }

  function connect(id) {
    const peer = seen.get(id)

    if (peer === undefined || !scanning) return

    scanning = false
    tried = id
    central.stopScan()

    log(`connecting to ${peer.name || id}`)

    try {
      central.connect(peer)
    } catch (err) {
      log(`error ${err.message}`)
    }
  }

  function pick(id) {
    refreshed = false
    connect(id)
  }

  function forget(id) {
    seen.delete(id)
    lastSeen.delete(id)
    peers.remove(id)
  }

  // BlueZ may answer service discovery from a stale cache; forget the peer
  // once and reconnect after it is rediscovered.
  function refresh(peripheral) {
    if (central.removeDevice === undefined || refreshed) {
      log('service not found')
      peripheral.destroy()
      return start()
    }

    refreshed = true
    retrying = peripheral.id
    log('service not found, refreshing peer')
    central.removeDevice(peripheral)
    start()
  }

  function start() {
    if (scanning || central.state !== 'poweredOn') return

    scanning = true
    log('scanning')
    central.startScan([SERVICE_UUID], scanOptions)
  }
}

function same(a, b) {
  return String(a).toLowerCase().replaceAll('-', '') === String(b).toLowerCase().replaceAll('-', '')
}

function talk(log, channel, view) {
  const stream = new FramedStream(channel)

  stream.on('data', (data) => view.chat(Buffer.from(data).toString()))
  stream.on('error', (err) => log(`channel error ${err.message}`))
  stream.on('close', () => log('channel closed'))

  return stream
}

function named(peer) {
  const data = peer.serviceData && peer.serviceData[SERVICE_UUID]

  return data ? Buffer.from(data).toString() : null
}

function advertise(log) {
  const server = new Server()
  const name = `Bare-${Bare.platform}`

  let stream = null

  const screen = viewFactory(
    () => {},
    (text) => {
      if (stream) stream.write(Buffer.from(text))
    }
  )

  screen.show('chat')

  const chat = new Characteristic(CHAT_UUID, { write: true, notify: true })

  let added = false
  let advertising = false
  let psm = null

  server.on('stateChange', (state) => {
    log(`state ${state}`)
    try {
      start()
    } catch (err) {
      log(`error ${err.message}`)
    }
  })

  server.on('serviceAdd', () => {
    added = true
    log('service added')
    start()
  })

  server.on('channelPublish', (published) => {
    psm = published
    log(`channel published psm ${psm}`)
    start()
  })

  server.on('readRequest', (req) => {
    const value = psm === null ? Buffer.alloc(0) : Buffer.from(String(psm))

    server.respondToRequest(req, Server.ATT_SUCCESS, value.subarray(req.offset))
  })

  server.on('channelOpen', (channel) => {
    log('channel open')
    stream = talk(log, channel, screen)
  })

  // A central that cannot open the channel subscribes to the chat instead.
  server.on('subscribe', (peer, uuid) => {
    if (stream !== null || !same(uuid, CHAT_UUID)) return

    log('gatt channel open')
    stream = talk(log, gatt.server(server, chat), screen)
  })

  server.on('error', (err) => log(`error ${err.code || ''} ${err.message}`))

  start()

  const stop = () => {
    if (stream) stream.end()
    server.stopAdvertising()
    server.destroy()
  }

  Bare.on('exit', stop)

  return { stop, ui: screen.ui }

  function start() {
    if (advertising || server.state !== 'poweredOn') return

    if (!added) return server.addService(new Service(SERVICE_UUID, [psmCharacteristic(), chat]))
    if (psm === null && L2CAP) return server.publishChannel()

    advertising = true

    log(`advertising as ${name}`)
    server.startAdvertising({ serviceUUIDs: [SERVICE_UUID], name })
    log.stats({ name, psm, service: SERVICE_UUID })
  }

  function psmCharacteristic() {
    return new Characteristic(PSM_UUID, { read: true })
  }
}
