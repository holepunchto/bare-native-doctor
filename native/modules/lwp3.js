const EventEmitter = require('events')
const { Central } = require('bare-bluetooth')
const lwp3 = require('bare-lwp3')
const viewFactory = require('../views/lwp3.jsx')

const DEFAULT_SPEED = 50
// The car stalls when full speed is commanded in reverse, so reverse is capped
// here. Forward is unaffected.
const MAX_REVERSE_SPEED = 75
const STEER_POWER = 30
const STEER_SPEED = 40
const STEER_MARGIN = 0.6

// iOS fails the first encrypted subscribe with "Encryption is insufficient"
// while the user is still typing the hub PIN. Retrying is the way through.
const PAIRING_RETRIES = 10
const PAIRING_RETRY_DELAY = 3000

// Connecting while a scan winds down gives GATT error 133 on Android.
const CONNECT_DELAY = 500

// Android BLE auth failures name no cause; the grant is the fix.
const GRANT =
  'adb shell pm grant to.holepunch.bare.native.doctor.dev ' +
  'android.permission.BLUETOOTH_SCAN android.permission.BLUETOOTH_CONNECT'

const isAndroid = Bare.platform === 'android'
const scanOptions = isAndroid ? { scanMode: Central.SCAN_MODE_LOW_LATENCY } : undefined

const colors = {
  blue: lwp3.LED_BLUE,
  green: lwp3.LED_GREEN,
  yellow: lwp3.LED_YELLOW,
  purple: lwp3.LED_PURPLE,
  red: lwp3.LED_RED,
  white: lwp3.LED_WHITE
}

module.exports = {
  name: 'LWP3',
  options: [],
  run(log) {
    return drive(log)
  }
}

function drive(log) {
  let central = null
  let hub = null
  let car = null
  let connectTimer = null
  let retryTimer = null
  let expectedOff = false
  let stopped = false
  let state = 'idle'
  let battery = null
  let speed = DEFAULT_SPEED
  let direction = 0

  const commands = {
    forward() {
      direction = 1
      car.drive(throttle())
      hub.led(lwp3.LED_BLUE)
    },
    backward() {
      direction = -1
      car.drive(throttle())
      hub.led(lwp3.LED_BLUE)
    },
    left() {
      car.steer(-1)
    },
    right() {
      car.steer(1)
    },
    stop() {
      direction = 0
      car.stop()
      hub.led(lwp3.LED_RED)
    },
    off() {
      expectedOff = true
      hub.off()
    }
  }

  const view = viewFactory({
    connect: start,
    forward: () => act('forward'),
    backward: () => act('backward'),
    left: () => act('left'),
    right: () => act('right'),
    stop: () => act('stop'),
    off: () => act('off'),
    led,
    speed: setSpeed
  })

  start()

  const stop = () => {
    if (stopped) return
    stopped = true

    // The view goes quiet first: teardown fires events that would render into
    // a window the runtime is freeing.
    view.close()

    drop()
    closeCentral()

    hub = null
    car = null
  }

  Bare.on('exit', stop)

  return { stop, ui: view.ui }

  function start() {
    if (stopped || state !== 'idle') return

    open().catch((err) => {
      if (stopped) return

      reset()
      fail(err)
    })
  }

  async function open() {
    closeCentral()

    setState('scanning')

    hub = await discover()

    if (stopped) return

    view.connected(hub.name)
    log(`connected ${hub.name || 'hub'}`)

    hub.on('message', (message) => {
      if (message.type === 'battery') {
        battery = message.level
        view.battery(message.level)
        stats()
      }
      if (message.type === 'error') fail(message.reason)
    })

    hub.on('disconnect', reset)

    hub.on('error', (err) => {
      if (err.code === 'DISCONNECT') {
        if (!expectedOff) fail(err)
        reset()
        return
      }

      fail(err)
    })

    hub.subscribeBattery()

    car = new Car(hub)

    setState('calibrating')

    if (!(await car.calibrate())) return

    hub.led(lwp3.LED_GREEN)
    setState('ready')
  }

  // First discovery wins: stop the scan, let it wind down, then connect.
  function discover() {
    return new Promise((resolve, reject) => {
      const ble = new Central()

      central = ble

      let picked = false
      let settled = false
      let retries = 0
      let subscribe = null
      let opened = null

      const settle = (err, value) => {
        if (settled) return

        settled = true

        if (err) reject(err)
        else resolve(value)
      }

      ble.on('stateChange', (next) => {
        log(`ble state ${next}`)

        if (next === 'poweredOn') {
          ble.startScan([lwp3.SERVICE_UUID], scanOptions)
        } else if (next === 'poweredOff' || next === 'unauthorized' || next === 'unsupported') {
          settle(new Error('bluetooth ' + next))
        }
      })

      ble.on('discover', (found) => {
        if (picked) return

        picked = true

        log(`discovered ${found.name || found.id}`)

        ble.stopScan()

        connectTimer = setTimeout(() => {
          connectTimer = null
          ble.connect(found)
        }, CONNECT_DELAY)
      })

      ble.on('connect', (peripheral) => {
        peripheral.on('servicesDiscover', (services) => {
          const service = services.find((entry) => same(entry.uuid, lwp3.SERVICE_UUID))

          if (service === undefined) return settle(new Error('lwp3 service not found'))

          peripheral.discoverCharacteristics(service)
        })

        peripheral.on('characteristicsDiscover', (service, characteristics) => {
          const characteristic = characteristics.find((entry) =>
            same(entry.uuid, lwp3.CHARACTERISTIC_UUID)
          )

          if (characteristic === undefined) {
            return settle(new Error('lwp3 characteristic not found'))
          }

          peripheral.on('notifyState', (changed, notifying) => {
            if (!notifying || opened !== null) return

            opened = new Hub(ble, peripheral, characteristic)

            settle(null, opened)
          })

          subscribe = () => peripheral.subscribe(characteristic)

          subscribe()
        })

        peripheral.on('error', (err) => {
          if (settled) return

          if (subscribe !== null && isPairing(err) && retries < PAIRING_RETRIES) {
            if (retries === 0) setState('pairing')

            retries++

            retryTimer = setTimeout(() => {
              retryTimer = null
              subscribe()
            }, PAIRING_RETRY_DELAY)

            return
          }

          settle(err)
        })

        peripheral.discoverServices([lwp3.SERVICE_UUID])
      })

      ble.on('error', (err) => {
        if (settled) return

        settle(err)
      })
    })
  }

  // Cuts the link without touching the central: an unexpected disconnect or a
  // failed start lands here inside a BLE event, where destroying the central
  // would free native state under its own callback. Writes to a dead hub are
  // best effort.
  function drop() {
    clearTimeout(connectTimer)
    clearTimeout(retryTimer)

    if (car !== null) car.cancel()
    if (hub !== null) hub.detach()

    try {
      if (car !== null) car.stop()
      if (hub !== null) hub.close()
    } catch (err) {
      log(`error ${err.message}`)
    }
  }

  function reset() {
    if (stopped) return

    drop()

    hub = null
    car = null
    expectedOff = false
    battery = null

    setState('idle')
  }

  function act(name) {
    if (car === null) return fail('not connected')

    commands[name]()
  }

  function led(name) {
    if (car === null) return fail('not connected')

    const color = colors[name]

    if (color !== undefined) hub.led(color)
  }

  function setSpeed(value) {
    speed = Math.max(0, Math.min(100, Math.round(value)))

    if (car !== null && direction !== 0) car.drive(throttle())

    stats()
  }

  function throttle() {
    return direction * (direction < 0 ? Math.min(speed, MAX_REVERSE_SPEED) : speed)
  }

  function setState(next) {
    state = next

    view.status(next)
    log(next)
    stats()
  }

  function fail(err) {
    const message = describe(err)

    view.error(message)
    log(`error ${message}`)
  }

  function stats() {
    log.stats({ state, battery: battery === null ? 'unknown' : `${battery}%`, speed: `${speed}%` })
  }

  function closeCentral() {
    if (central === null) return

    central.stopScan()
    central.destroy()
    central = null
  }
}

// A connected LEGO hub. Wraps the single LWP3 characteristic: every command is
// an encoded message written to it, every notification an encoded message read
// back off it. detach() turns every listener into a no-op so teardown can pull
// the link down without callbacks firing into freed state.
class Hub extends EventEmitter {
  constructor(central, peripheral, characteristic) {
    super()

    this._central = central
    this._peripheral = peripheral
    this._characteristic = characteristic
    this._attached = new Set()
    this._closed = false

    central.on('disconnect', () => {
      if (!this._closed) this.emit('disconnect')
    })

    central.on('error', (err) => {
      if (!this._closed) this.emit('error', err)
    })

    peripheral.on('error', (err) => {
      if (!this._closed) this.emit('error', err)
    })

    peripheral.on('notify', (characteristic, data) => {
      if (this._closed || data === null || data.byteLength === 0) return

      const message = lwp3.decode(data)

      if (message.type === 'attachedIo') {
        if (message.event === 0x00) this._attached.delete(message.port)
        else this._attached.add(message.port)
      }

      this.emit('message', message)
    })
  }

  get attached() {
    return this._attached
  }

  get name() {
    return this._peripheral.name
  }

  power(port, power) {
    this._write(lwp3.startPower(port, power))
  }

  brake(port) {
    this._write(lwp3.brake(port))
  }

  goto(port, position, speed) {
    this._write(lwp3.gotoAbsolutePosition(port, position, speed))
  }

  watch(port) {
    this._write(lwp3.subscribe(port, lwp3.MODE_POSITION))
  }

  pair(portA, portB) {
    this._write(lwp3.connectVirtualPort(portA, portB))
  }

  speeds(port, speedA, speedB) {
    this._write(lwp3.startSpeeds(port, speedA, speedB))
  }

  subscribeBattery() {
    this._write(lwp3.subscribeBattery())
  }

  led(color) {
    this._write(lwp3.led(lwp3.LED_PORT, color))
  }

  off() {
    this._write(lwp3.switchOff())
  }

  detach() {
    this._closed = true
    this.removeAllListeners()
  }

  close() {
    this._central.disconnect(this._peripheral)
  }

  _write(message) {
    this._peripheral.write(this._characteristic, message, false)
  }
}

// The car on top of the hub: two paired drive motors on A+B, a steering motor
// on D whose range is learned by pushing it against both end stops. calibrate()
// resolves false when cancelled mid-push; cancel() keeps teardown from leaving
// a sleep running past the link.
class Car {
  constructor(hub) {
    this._hub = hub
    this._center = 0
    this._range = 0
    this._position = 0
    this._drive = null
    this._sleeps = new Set()
    this._cancelled = false

    hub.on('message', (message) => {
      if (message.type === 'portValue' && message.port === lwp3.PORT_D) {
        this._position = message.value
      }
      if (message.type === 'attachedIo' && message.ports) {
        this._drive = message.port
      }
    })
  }

  async calibrate() {
    if (!(await this._sleep(800))) return false

    for (const port of [lwp3.PORT_A, lwp3.PORT_B, lwp3.PORT_D]) {
      if (!this._hub.attached.has(port)) {
        throw new Error('no motor on port ' + 'ABCD'[port])
      }
    }

    this._hub.pair(lwp3.PORT_A, lwp3.PORT_B)
    this._hub.watch(lwp3.PORT_D)
    if (!(await this._sleep(200))) return false

    if (this._drive === null) {
      throw new Error('drive motors did not pair')
    }

    this._hub.power(lwp3.PORT_D, -STEER_POWER)
    if (!(await this._sleep(1000))) return false
    this._hub.power(lwp3.PORT_D, 0)
    if (!(await this._sleep(300))) return false
    const left = this._position

    this._hub.power(lwp3.PORT_D, STEER_POWER)
    if (!(await this._sleep(1000))) return false
    this._hub.power(lwp3.PORT_D, 0)
    if (!(await this._sleep(300))) return false
    const right = this._position

    this._center = Math.round((left + right) / 2)
    this._range = Math.round(((right - left) / 2) * STEER_MARGIN)

    this.steer(0)

    return true
  }

  drive(speed) {
    if (speed === 0) {
      this._hub.brake(lwp3.PORT_A)
      this._hub.brake(lwp3.PORT_B)
    } else {
      this._hub.speeds(this._drive, speed, speed)
    }
  }

  steer(direction) {
    this._hub.power(lwp3.PORT_D, 0)
    this._hub.goto(lwp3.PORT_D, this._center + direction * this._range, STEER_SPEED)
  }

  stop() {
    this.drive(0)
    this.steer(0)
  }

  cancel() {
    this._cancelled = true

    for (const done of this._sleeps) done()

    this._sleeps.clear()
  }

  _sleep(ms) {
    return new Promise((resolve) => {
      const done = () => {
        clearTimeout(timer)
        this._sleeps.delete(done)
        resolve(!this._cancelled)
      }

      const timer = setTimeout(done, ms)

      this._sleeps.add(done)
    })
  }
}

function isPairing(err) {
  if (!err) return false

  return /encryption|authentication|insufficient/i.test(
    (err.code || '') + ' ' + (err.message || '')
  )
}

function describe(err) {
  const message = err.message || String(err)
  const auth = /unauthorized|permission|denied|security/i.test((err.code || '') + ' ' + message)

  return isAndroid && auth ? `${message} - missing the Bluetooth grant: ${GRANT}` : message
}

function same(a, b) {
  return String(a).toLowerCase().replaceAll('-', '') === String(b).toLowerCase().replaceAll('-', '')
}
