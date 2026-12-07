const fs = require('bare-fs')
const os = require('bare-os')
const ffmpeg = require('bare-ffmpeg')
const top = require('process-top')()
const viewFactory = require('../views/videocapture.jsx')

const PREVIEW_MS = 100

module.exports = {
  name: 'VideoCapture',
  options: ['front', 'back'],
  run(log, option) {
    return capture(log, option === 'front' ? '1' : '0')
  }
}

function capture(log, camera) {
  const options = new ffmpeg.Dictionary()

  if (Bare.platform === 'ios') {
    options.set('framerate', '60')
    options.set('video_size', '352x288')
    options.set('pixel_format', 'nv12')
    options.set('video_device_index', camera)
    options.set('preset', 'ultrafast')
    options.set('input_queue_size', '3')
  } else {
    options.set('framerate', '30')
    options.set('video_size', '640x480')
    options.set('pixel_format', 'yuv420p')
    options.set('camera_index', camera)
    options.set('input_queue_size', '3')
  }

  const inputFormatContext = new ffmpeg.InputFormatContext(new ffmpeg.InputFormat(), options, '0:')
  const bestStream = inputFormatContext.getBestStream(ffmpeg.constants.mediaTypes.VIDEO)

  if (!bestStream) {
    inputFormatContext.destroy()
    throw new Error(`no video stream for camera ${camera}`)
  }

  const decoder = bestStream.decoder()

  decoder.open()

  const { width, height } = decoder
  const rgba = ffmpeg.constants.pixelFormats.RGBA

  const rawFrame = new ffmpeg.Frame()
  const rgbaFrame = new ffmpeg.Frame()
  rgbaFrame.width = width
  rgbaFrame.height = height
  rgbaFrame.format = rgba
  rgbaFrame.alloc()

  const toRGBA = new ffmpeg.Scaler(decoder.pixelFormat, width, height, rgba, width, height)
  const toDowngradedRGBA = new ffmpeg.Scaler(
    decoder.pixelFormat,
    width,
    height,
    rgba,
    width / 2,
    height / 2
  )

  let scaler = toRGBA
  let downscaled = false
  let busy = false
  let stopped = false
  let frames = 0
  let sampled = 0
  let previewed = 0
  let slot = 0

  const files = [tmp(0), tmp(1)]
  const view = viewFactory(toggle)

  const loop = setInterval(tick, 1000 / 30)
  const stats = setInterval(sample, 1000)

  const stop = () => {
    if (stopped) return
    stopped = true

    clearInterval(loop)
    clearInterval(stats)

    inputFormatContext.destroy()
    rawFrame.destroy()
    rgbaFrame.destroy()
    toRGBA.destroy()
    toDowngradedRGBA.destroy()

    for (const file of files) if (fs.existsSync(file)) fs.unlinkSync(file)
  }

  Bare.on('exit', stop)

  return { stop, ui: view.ui }

  function tick() {
    if (busy || stopped) return
    busy = true

    try {
      const packet = new ffmpeg.Packet()

      if (!inputFormatContext.readFrame(packet)) return

      // Raw frames arrive as one packet; anything smaller is not a frame.
      if (packet.data.byteLength < width * height * 1.5) {
        packet.unref()
        return
      }

      const sent = decoder.sendPacket(packet)

      packet.unref()

      if (!sent) return

      while (decoder.receiveFrame(rawFrame)) {
        const image = new ffmpeg.Image(rgba, rgbaFrame.width, rgbaFrame.height)

        scaler.scale(rawFrame, rgbaFrame)

        // read, not fill: sws_scale overruns an exact-sized buffer
        image.read(rgbaFrame)

        frames++

        preview(image)
      }
    } catch (err) {
      log(`error ${err.message}`)
      stop()
    } finally {
      busy = false
    }
  }

  function preview(image) {
    const now = Date.now()

    if (now - previewed < PREVIEW_MS) return

    previewed = now

    const file = files[slot]

    slot = 1 - slot

    fs.writeFileSync(file, bmp(image.data, rgbaFrame.width, rgbaFrame.height))

    view.preview(file, rgbaFrame.width, rgbaFrame.height)
  }

  function toggle() {
    downscaled = !downscaled
    scaler = downscaled ? toDowngradedRGBA : toRGBA
    rgbaFrame.width = downscaled ? width / 2 : width
    rgbaFrame.height = downscaled ? height / 2 : height
  }

  function sample() {
    log.stats({
      frames,
      fps: frames - sampled,
      resolution: `${rgbaFrame.width}x${rgbaFrame.height}`,
      cpu: pct(top.cpu().percent)
    })

    sampled = frames
  }
}

function tmp(slot) {
  return `${os.tmpdir()}/bare-doctor-videocapture-${slot}.bmp`
}

// BITMAPFILEHEADER + BITMAPINFOHEADER, 32 bpp, top-down rows (negative
// biHeight), pixels swizzled RGBA to BGRA.
function bmp(data, width, height) {
  const size = width * height * 4
  const out = Buffer.alloc(54 + size)

  out.writeUInt16LE(0x4d42, 0) // 'BM'
  out.writeUInt32LE(out.byteLength, 2)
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

  return out
}

function pct(value) {
  return `${(value * 100).toFixed(1)} %`
}
