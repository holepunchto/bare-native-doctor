const fs = require('bare-fs')
const os = require('bare-os')
const ffmpeg = require('bare-ffmpeg')
const top = require('process-top')()
const viewFactory = require('../views/videocapture.jsx')

const PREVIEW_MS = 100
const STALL_MS = 2000

module.exports = {
  name: 'VideoCapture',
  options: ['front', 'back'],
  run(log, option) {
    return capture(log, option === 'front' ? '1' : '0')
  }
}

function capture(log, camera) {
  // One packet reused across frames; a fresh one per frame is garbage the
  // collector has to chase.
  const packet = new ffmpeg.Packet()
  const files = [tmp(0), tmp(1)]
  const view = viewFactory(toggle)

  const rgba = ffmpeg.constants.pixelFormats.RGBA

  let inputFormatContext = null
  let decoder = null
  let rawFrame = null
  let rgbaFrame = null
  let toRGBA = null
  let toDowngradedRGBA = null
  let scaler = null
  let image = null
  let width = 0
  let height = 0
  let downscaled = false
  let busy = false
  let stopped = false
  let frames = 0
  let sampled = 0
  let previewed = 0
  let lastFrame = 0
  let openError = ''
  let slot = 0

  open()

  const loop = setInterval(tick, 1000 / 30)
  const stats = setInterval(sample, 1000)

  const stop = () => {
    if (stopped) return
    stopped = true

    clearInterval(loop)
    clearInterval(stats)

    try {
      close()
      packet.destroy()
    } catch (err) {
      log(`error ${err.message}`)
    }

    for (const file of files) if (fs.existsSync(file)) fs.unlinkSync(file)
  }

  Bare.on('exit', stop)

  return { stop, ui: view.ui }

  function open() {
    const options = new ffmpeg.Dictionary()

    if (Bare.platform === 'ios') {
      options.set('framerate', '60')
      options.set('video_size', '352x288')
      options.set('pixel_format', 'nv12')
      options.set('video_device_index', camera)
      options.set('preset', 'ultrafast')
      options.set('input_queue_size', '3')
    } else if (Bare.platform === 'win32') {
      // dshow has no camera_index, and takes the pixel format the camera offers.
      options.set('framerate', '30')
      options.set('video_size', '640x480')
      // A dshow read blocks until the next frame, which starves the event loop.
      // AVFMT_FLAG_NONBLOCK, which this FFmpeg build does not know by name.
      options.set('fflags', '4')
    } else {
      options.set('framerate', '30')
      options.set('video_size', '640x480')
      options.set('pixel_format', 'yuv420p')
      options.set('camera_index', camera)
      options.set('input_queue_size', '3')
    }

    // android_camera needs the runtime CAMERA grant; without it the open fails
    // as a bare external library error that names no cause.
    let context

    try {
      context = new ffmpeg.InputFormatContext(new ffmpeg.InputFormat(), options, url(camera))
    } catch (err) {
      if (Bare.platform === 'android') {
        throw new Error(
          `${err.message} - camera unavailable in the background, or missing the CAMERA ` +
            'grant: adb shell pm grant to.holepunch.bare.native.doctor.dev android.permission.CAMERA'
        )
      }

      throw err
    }

    try {
      const bestStream = context.getBestStream(ffmpeg.constants.mediaTypes.VIDEO)

      if (!bestStream) throw new Error(`no video stream for camera ${camera}`)

      const opened = bestStream.decoder()

      opened.open()

      const w = opened.width
      const h = opened.height

      const raw = new ffmpeg.Frame()
      const scaled = new ffmpeg.Frame()

      scaled.width = w
      scaled.height = h
      scaled.format = rgba
      scaled.alloc()

      inputFormatContext = context
      decoder = opened
      rawFrame = raw
      rgbaFrame = scaled
      width = w
      height = h
      toRGBA = new ffmpeg.Scaler(opened.pixelFormat, w, h, rgba, w, h)
      toDowngradedRGBA = new ffmpeg.Scaler(opened.pixelFormat, w, h, rgba, w / 2, h / 2)
    } catch (err) {
      context.destroy()
      throw err
    }

    applyScale()
    lastFrame = Date.now()
  }

  function close() {
    if (inputFormatContext === null) return

    inputFormatContext.destroy()
    rawFrame.destroy()
    rgbaFrame.destroy()
    toRGBA.destroy()
    toDowngradedRGBA.destroy()

    inputFormatContext = null
    decoder = null
    rawFrame = null
    rgbaFrame = null
    toRGBA = null
    toDowngradedRGBA = null
    scaler = null
    image = null
  }

  function applyScale() {
    scaler = downscaled ? toDowngradedRGBA : toRGBA
    rgbaFrame.width = downscaled ? width / 2 : width
    rgbaFrame.height = downscaled ? height / 2 : height

    // One flattening image per size; a fresh one per frame is megabytes of
    // garbage per second.
    image = new ffmpeg.Image(rgba, rgbaFrame.width, rgbaFrame.height)
  }

  // The camera goes away when the app is backgrounded and never comes back on
  // its own, so a stalled stream is reopened until frames flow again.
  function reopen() {
    if (inputFormatContext !== null) {
      log('stream stalled, reopening the camera')
      close()
    }

    try {
      open()
    } catch (err) {
      if (err.message !== openError) {
        openError = err.message
        log(`error ${err.message}`)
      }

      return
    }

    openError = ''
    log('camera reopened')
  }

  function tick() {
    if (busy || stopped || inputFormatContext === null) return
    busy = true

    try {
      if (!inputFormatContext.readFrame(packet)) return

      // Raw frames arrive as one packet; anything smaller is not a frame.
      if (packet.data.byteLength < width * height * 1.5) return

      if (!decoder.sendPacket(packet)) return

      while (decoder.receiveFrame(rawFrame)) {
        scaler.scale(rawFrame, rgbaFrame)

        frames++
        lastFrame = Date.now()

        preview()
      }
    } catch (err) {
      log(`error ${err.message}`)
      stop()
    } finally {
      packet.unref()
      busy = false
    }
  }

  function preview() {
    const now = Date.now()

    if (now - previewed < PREVIEW_MS) return

    previewed = now

    const file = files[slot]

    slot = 1 - slot

    // read, not fill: sws_scale overruns an exact-sized buffer
    image.read(rgbaFrame)

    fs.writeFileSync(file, bmp(image.data, rgbaFrame.width, rgbaFrame.height))

    view.preview(file, rgbaFrame.width, rgbaFrame.height)
  }

  function toggle() {
    if (stopped) return

    downscaled = !downscaled

    if (inputFormatContext !== null) applyScale()
  }

  function sample() {
    const { rss, heapUsed, heapTotal } = top.memory()

    log.stats({
      frames,
      fps: frames - sampled,
      resolution: `${downscaled ? width / 2 : width}x${downscaled ? height / 2 : height}`,
      cpu: pct(top.cpu().percent),
      rss: `${mb(rss)} MB`,
      heap: `${mb(heapUsed)} / ${mb(heapTotal)} MB`
    })

    sampled = frames

    if (!stopped && Date.now() - lastFrame > STALL_MS) reopen()
  }
}

// dshow opens a camera by name, the others by index.
function url(camera) {
  if (Bare.platform !== 'win32') return '0:'

  const cameras = ffmpeg.InputFormat.listDevices().filter((device) =>
    device.mediaTypes.includes(ffmpeg.constants.mediaTypes.VIDEO)
  )

  if (cameras.length === 0) throw new Error('no camera')

  return `video=${cameras[Math.min(Number(camera), cameras.length - 1)].name}`
}

function tmp(slot) {
  return `${os.tmpdir()}/bare-doctor-videocapture-${slot}.bmp`
}

// BITMAPFILEHEADER + BITMAPINFOHEADER, 32 bpp, top-down rows (negative
// biHeight), pixels swizzled RGBA to BGRA. One scratch buffer is reused across
// previews: a fresh one per preview is megabytes of garbage per second.
let scratch = Buffer.alloc(0)

function bmp(data, width, height) {
  const size = width * height * 4

  if (scratch.length < 54 + size) scratch = Buffer.alloc(54 + size)

  const out = scratch

  out.writeUInt16LE(0x4d42, 0) // 'BM'
  out.writeUInt32LE(54 + size, 2)
  out.writeUInt32LE(54, 10)
  out.writeUInt32LE(40, 14)
  out.writeUInt32LE(width, 18)
  out.writeInt32LE(-height, 22)
  out.writeUInt16LE(1, 26)
  out.writeUInt16LE(32, 28)
  out.writeUInt32LE(size, 34)

  for (let src = 0, dst = 54; src < size; src += 4, dst += 4) {
    out[dst] = data[src + 2]
    out[dst + 1] = data[src + 1]
    out[dst + 2] = data[src]
    out[dst + 3] = 255
  }

  return out.subarray(0, 54 + size)
}

function pct(value) {
  return `${(value * 100).toFixed(1)} %`
}

function mb(bytes) {
  return `${(bytes / 1024 ** 2).toFixed(1)}`
}
