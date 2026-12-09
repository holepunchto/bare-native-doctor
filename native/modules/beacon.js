// A LoRa radio as a dead drop for one hypercore key.
//
// The key lives in channel slot 1: ChannelSettings.psk is capped at 32 bytes,
// exactly the size of a hypercore key, and every phone that connects is handed
// the slots without asking. The content syncs phone to phone over the
// Hyperswarm DHT. A radio takes one BLE client at a time.

const os = require('bare-os')
const b4a = require('b4a')
const z32 = require('z32')
const Corestore = require('corestore')
const Hyperswarm = require('hyperswarm')
const meshtastic = require('bare-meshtastic')
const { Client, Mailbox } = meshtastic
const { Central } = require('bare-bluetooth')
const viewFactory = require('../views/beacon.jsx')

const SLOT = 1
const LABEL = 'beacon'

const MTU = 512

// The passkey from a read expires after 300 seconds.
const ADMIN_TIMEOUT = 10000

const CLONE_TIMEOUT = 30000

const RELEASE_TIMEOUT = 2000

// iOS fails the first encrypted operation with "Encryption is insufficient"
// while the user is still typing the PIN. Retrying is the way through.
const PAIRING_RETRIES = 10
const PAIRING_RETRY_DELAY = 3000

// Connecting while a scan winds down gives GATT error 133 on Android.
const CONNECT_DELAY = 500

const FIND_TIMEOUT = 15000

const scanOptions =
  Bare.platform === 'android' ? { scanMode: Central.SCAN_MODE_LOW_LATENCY } : undefined

// bare-os rides in with the bare-* addons, like bare-fs in videocapture. The
// keypair the corestore keeps must outlive one session: the app's temporary
// directory survives restarts on both platforms, while the home directory is
// not writable on Android (it answers EPERM).
const STORAGE = `${os.tmpdir()}/bare-doctor-beacon`

module.exports = {
  name: 'Beacon',
  options: [],
  run(log) {
    return beacon(log)
  }
}

function beacon(log) {
  const view = viewFactory({
    scan: lookAround,
    look: (id) => errand('looking', () => look(id)),
    read: () => errand('reading', () => read()),
    append: (text) => errand('writing', () => append(text)),
    replace: (text) => errand('writing', () => replace(text))
  })

  let central = null
  const found = new Map()
  const timers = new Set()

  let store = null
  let swarm = null
  let peers = 0
  let serving = null

  let target = null
  let slot = null
  let held = null
  let link = null
  let settleLink = null

  let running = false
  let stopped = false

  lookAround()

  const stop = () => {
    if (stopped) return
    stopped = true

    // The view goes quiet first: teardown fires socket closes and drains
    // promises that would render into a window the runtime is freeing.
    view.close()

    for (const timer of timers) cancel(timer)

    if (held !== null) {
      try {
        held.destroy()
      } catch (err) {
        log(`error ${err.message}`)
      }
    }

    // Synchronous on purpose: a central deferred past exit leaves Android's
    // scan callback registered and the next advertisement segfaults.
    destroy()

    if (swarm !== null) {
      swarm.destroy()
      swarm = null
    }

    if (store !== null) {
      store.close()
      store = null
    }
  }

  Bare.on('exit', stop)

  return { stop, ui: view.ui }

  function later(fn, delay) {
    const timer = setTimeout(() => {
      timers.delete(timer)
      fn()
    }, delay)

    timers.add(timer)

    return timer
  }

  function cancel(timer) {
    clearTimeout(timer)
    timers.delete(timer)
  }

  function sample() {
    log.stats({
      peers,
      blocks: slot === null ? 0 : slot.blocks,
      serving: serving === null ? 0 : serving
    })
  }

  function report(err) {
    if (stopped) return

    const error = granted(err)

    log(`error ${error.message}`)
    view.error(error.message)
  }

  // One errand at a time: a radio takes one BLE client and the DHT work is
  // not cheap enough to overlap.
  function errand(what, task) {
    if (running) return report(new Error('already busy'))

    running = true
    view.busy(what)

    task()
      .catch(report)
      .finally(() => {
        running = false
        view.busy(null)
      })
  }

  // A teardown race can leave a closed store behind and every errand after it
  // answers "Corestore is closed"; reopening on demand keeps them alive.
  function openStore() {
    if (store === null || store.closing) store = new Corestore(STORAGE)

    return store
  }

  // Never at module load: native work there dies without a stack.
  async function network() {
    if (stopped) throw new Error('stopped')
    if (swarm !== null) return swarm

    openStore()
    swarm = new Hyperswarm()

    swarm.on('connection', (socket, info) => {
      if (stopped) return

      peers++
      log(`peer connected ${z32.encode(info.publicKey).slice(0, 8)} total ${peers}`)
      view.peers(peers)
      sample()

      socket.on('close', () => {
        if (stopped) return

        peers--
        view.peers(peers)
        sample()
      })

      openStore().replicate(socket)
    })

    swarm.on('error', (err) => report(new Error(`swarm: ${err.message}`)))

    // A lookup before this resolves against an empty routing table: zero
    // peers, no error.
    await swarm.dht.ready()
    log(`network up, dht bootstrapped=${swarm.dht.bootstrapped}`)

    return swarm
  }

  async function withRadio(id, task) {
    let radio = null

    try {
      radio = await connect(id)

      held = radio

      await new Promise((resolve, reject) => {
        radio.once('ready', resolve)
        radio.once('error', reject)
        radio.sync()
      })

      return await task(radio)
    } finally {
      await released()
      destroy()
    }
  }

  // The stream drops the BLE link asynchronously, and the central cannot be
  // destroyed before that has landed.
  function released() {
    if (held !== null) {
      const radio = held

      held = null

      link = new Promise((resolve) => {
        settleLink = resolve
      })

      radio.once('close', settleLink)
      radio.destroy()
    }

    if (link === null) return Promise.resolve()

    later(settleLink, RELEASE_TIMEOUT)

    return link
  }

  function destroy() {
    if (central === null) return

    central.stopScan()
    central.destroy()
    central = null
    found.clear()
  }

  // iOS withholds the advertised GAP name from the scan callback; the service
  // data or the id stands in rather than a blank row.
  function named(peripheral) {
    const data = peripheral.serviceData && peripheral.serviceData[meshtastic.SERVICE_UUID]
    const advertised = data ? Buffer.from(data).toString() : ''

    return (
      peripheral.name ||
      (/^[\x20-\x7e]{1,16}$/.test(advertised) ? advertised : null) ||
      peripheral.id
    )
  }

  function scan({ onDiscover, onError = report } = {}) {
    destroy()

    const port = new Central()

    central = port

    port.on('stateChange', (state) => {
      log(`ble state ${state}`)

      if (state === 'poweredOn') {
        if (stopped || central !== port) return
        port.startScan([meshtastic.SERVICE_UUID], scanOptions)
      } else if (state === 'poweredOff' || state === 'unauthorized' || state === 'unsupported') {
        onError(new Error(`bluetooth ${state}`))
      }
    })

    port.on('discover', (peripheral) => {
      if (found.has(peripheral.id)) return

      found.set(peripheral.id, peripheral)
      log(`Found ${named(peripheral)}`)

      if (onDiscover) onDiscover(peripheral)
    })

    port.on('error', onError)
  }

  function find(id) {
    return new Promise((resolve, reject) => {
      const timer = later(() => reject(new Error('radio is not in range')), FIND_TIMEOUT)

      scan({
        onDiscover: (peripheral) => {
          if (peripheral.id !== id) return

          cancel(timer)
          resolve()
        },
        onError: (err) => {
          cancel(timer)
          reject(err)
        }
      })
    })
  }

  function dial(id) {
    return new Promise((resolve, reject) => {
      const peripheral = found.get(id)

      if (peripheral === undefined) return reject(new Error(`no radio with id ${id}`))

      const port = central

      let client = null
      let subscribe = null
      let retries = 0
      let timer = null

      port.stopScan()

      const settle = (err, value) => {
        cancel(timer)
        port.off('connect', onconnect)
        port.off('error', onerror)

        if (err) reject(err)
        else resolve(value)
      }

      const onerror = (err) => {
        if (!client) settle(err)
      }

      const onconnect = (connected) => {
        connected.on('servicesDiscover', (services) => {
          const service = services.find((s) => is(s, meshtastic.SERVICE_UUID))
          if (!service) return settle(new Error('meshtastic service not found'))

          connected.discoverCharacteristics(service)
        })

        connected.on('characteristicsDiscover', (service, characteristics) => {
          const pick = (uuid) => characteristics.find((c) => is(c, uuid))

          const wanted = {
            toRadio: pick(meshtastic.TO_RADIO_UUID),
            fromRadio: pick(meshtastic.FROM_RADIO_UUID),
            fromNum: pick(meshtastic.FROM_NUM_UUID)
          }

          for (const name of Object.keys(wanted)) {
            if (!wanted[name]) return settle(new Error(`${name} characteristic not found`))
          }

          connected.on('notifyState', (characteristic, isNotifying) => {
            if (!isNotifying || client) return
            if (!is(characteristic, meshtastic.FROM_NUM_UUID)) return

            const mailbox = new Mailbox(connected, wanted, {
              close: () => port.disconnect(connected)
            })

            // The module logs through a bare-logger interface; the app's
            // logger is a plain function, so only the level the Client uses is
            // wired.
            client = new Client(mailbox)

            client.name = connected.name
            port.on('disconnect', () => client.emit('disconnect'))
            settle(null, client)
          })

          subscribe = () => connected.subscribe(wanted.fromNum)
          subscribe()
        })

        connected.on('error', (err) => {
          if (client) return client.emit('error', err)

          log(`peripheral error ${err.code || ''} ${err.message}`)

          if (subscribe && isPairing(err) && retries < PAIRING_RETRIES) {
            if (retries === 0) view.busy('pairing')
            retries++
            later(() => {
              if (stopped || central !== port) return
              subscribe()
            }, PAIRING_RETRY_DELAY)
            return
          }

          settle(err)
        })

        connected.requestMtu(MTU)
        connected.discoverServices([meshtastic.SERVICE_UUID])
      }

      port.on('connect', onconnect)
      port.on('error', onerror)

      timer = later(() => {
        if (stopped || central !== port) return
        port.connect(peripheral)
      }, CONNECT_DELAY)
    })
  }

  async function connect(id) {
    if (!found.has(id)) await find(id)

    return dial(id)
  }

  function readSlot(radio) {
    const channel = radio.channels.get(SLOT)
    if (!channel || channel.name !== LABEL) return null
    if (!channel.psk || channel.psk.length !== meshtastic.CHANNEL_PSK_SIZE) return null

    return z32.encode(channel.psk)
  }

  // Every admin write must echo the passkey from a read.
  function passkey(radio) {
    return new Promise((resolve, reject) => {
      const timer = later(() => {
        radio.off('admin', onadmin)
        reject(new Error('the radio did not answer an admin read - is it ours to write to?'))
      }, ADMIN_TIMEOUT)

      function onadmin(admin) {
        if (!admin.passkey) return

        cancel(timer)
        radio.off('admin', onadmin)
        resolve(admin.passkey)
      }

      radio.on('admin', onadmin)
      radio.getChannel(SLOT)
    })
  }

  // The echo is the only confirmation that a write survived.
  function confirm(radio, expected) {
    return new Promise((resolve, reject) => {
      const timer = later(() => {
        radio.off('admin', onadmin)
        reject(new Error(`the radio did not keep the key in slot ${SLOT}`))
      }, ADMIN_TIMEOUT)

      function onadmin(admin) {
        if (!admin.channel || admin.channel.index !== SLOT) return
        if (!admin.channel.psk || z32.encode(admin.channel.psk) !== expected) return

        cancel(timer)
        radio.off('admin', onadmin)
        resolve()
      }

      radio.on('admin', onadmin)
      radio.getChannel(SLOT)
    })
  }

  // Corestore kept the keypair, so reopening our own key is still writable.
  async function look(id) {
    target = id

    const key = await withRadio(id, async (radio) => {
      view.connected(radio.name)
      return readSlot(radio)
    })

    if (!key) {
      slot = null
      log('Radio is empty')
      view.slot(null)
      sample()
      return
    }

    await network()
    const core = openStore().get({ key: b4a.from(z32.decode(key)) })
    await core.ready()

    slot = { key, mine: core.writable, blocks: core.length }
    log('Radio holds a key')
    log(`slot holds ${key.slice(0, 8)} ${core.writable ? '(ours)' : '(theirs)'}`)
    view.slot(slot)
    sample()

    if (core.writable) await serve(core)
  }

  async function read() {
    if (slot === null) throw new Error('this radio holds nothing')

    await network()
    const core = openStore().get({ key: b4a.from(z32.decode(slot.key)) })
    await core.ready()

    // update() only blocks while something is still looking for peers.
    const done = core.findingPeers()
    swarm.join(core.discoveryKey, { server: false, client: true })
    swarm.flush().then(done, done)

    await core.update()
    log(`update done, length ${core.length}, peers ${peers}`)

    if (core.length === 0) await waitForBlocks(core)

    const blocks = []
    for (let i = 0; i < core.length; i++) {
      blocks.push(Buffer.from(await core.get(i)).toString())
    }

    slot = { ...slot, blocks: core.length }
    log(`Read ${blocks.length} blocks`)
    view.blocks(blocks)
    view.slot(slot)
    sample()
  }

  async function append(text) {
    if (slot === null) throw new Error('this radio holds nothing')
    if (!slot.mine) throw new Error('that core was written by someone else')

    await network()
    const core = openStore().get({ key: b4a.from(z32.decode(slot.key)) })
    await core.ready()
    await core.append(Buffer.from(text))
    await serve(core)

    slot = { ...slot, blocks: core.length }
    view.slot(slot)
    sample()
  }

  async function replace(text) {
    if (target === null) throw new Error('no radio')

    await network()
    const core = openStore().get({ name: `beacon-${Date.now()}` })
    await core.ready()
    await core.append(Buffer.from(text))

    await serve(core)

    const key = z32.encode(core.key)

    await withRadio(target, async (radio) => {
      view.busy('writing')
      radio.setChannel(SLOT, { name: LABEL, psk: core.key }, await passkey(radio))
      await confirm(radio, key)
    })

    slot = { key, mine: true, blocks: core.length }
    view.slot(slot)
    sample()
  }

  // flushed() means the DHT can route to us; swarm.flush() answers something else.
  async function serve(core) {
    const discovery = swarm.join(core.discoveryKey, { server: true, client: false })
    await discovery.flushed()
    log(`serving ${core.length} blocks on the dht`)

    serving = core.length
    view.serving(serving)
    sample()
  }

  function waitForBlocks(core) {
    return new Promise((resolve, reject) => {
      const timer = later(() => {
        core.off('append', onappend)
        reject(
          new Error('nobody on the DHT is serving that core - is the publisher still running?')
        )
      }, CLONE_TIMEOUT)

      function onappend() {
        cancel(timer)
        core.off('append', onappend)
        resolve()
      }

      core.on('append', onappend)
    })
  }

  function lookAround() {
    target = null
    slot = null

    view.reset()
    log('Looking for radios...')

    scan({
      onDiscover: (peripheral) => view.update(peripheral.id, named(peripheral), peripheral.rssi)
    })
  }
}

function is(characteristic, uuid) {
  return characteristic.uuid.toLowerCase() === uuid
}

function isPairing(err) {
  if (!err) return false

  return /encryption|authentication|insufficient/i.test(`${err.code || ''} ${err.message || ''}`)
}

// Android BLE auth failures name no cause; point at the external grant like
// the camera module does.
function granted(err) {
  const auth =
    isPairing(err) || /unauthoriz|denied|permission/i.test(`${err.code || ''} ${err.message || ''}`)

  if (Bare.platform !== 'android' || !auth) return err

  return new Error(
    `${err.message} - missing the Bluetooth grants: ` +
      'adb shell pm grant to.holepunch.bare.native.doctor.dev ' +
      'android.permission.BLUETOOTH_SCAN android.permission.BLUETOOTH_CONNECT'
  )
}
