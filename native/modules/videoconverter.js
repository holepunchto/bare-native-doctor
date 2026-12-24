const fs = require('bare-fs')
const http = require('bare-http1')
const ffmpeg = require('bare-ffmpeg')
const { video } = require('bare-media')
const viewFactory = require('../views/videoconverter.jsx')

const HTTP_PORT = 8765
const PREFETCH_AHEAD = 2
const MIN_SEGMENTS = 5
const STREAM_URL = 'http://127.0.0.1:' + HTTP_PORT + '/stream.m3u8'

// The specifiers are literals so the packer collects the samples as assets and
// require.asset() resolves them to the materialized files at runtime.
const samples = {
  'sample_30s-mkv.mkv': () => require.asset('../../assets/videos/sample_30s-mkv.mkv'),
  'sample_30s-avi.avi': () => require.asset('../../assets/videos/sample_30s-avi.avi')
}

// The video codec and its encoder; without one there is nothing to stream.
// h264_mf refuses to run on a UI thread, so Windows encodes VP9 in software.
const ENCODERS = {
  ios: ['H264', 'h264_videotoolbox'],
  darwin: ['H264', 'h264_videotoolbox'],
  win32: ['VP9', 'libvpx-vp9']
}

let registry = null

module.exports =
  ENCODERS[Bare.platform] !== undefined
    ? {
        name: 'VideoConverter',
        options: ['sample_30s-mkv.mkv', 'sample_30s-avi.avi'],
        run
      }
    : { name: 'VideoConverter', options: [], ui: viewFactory(() => {}).ui }

function run(log, option) {
  const screen = viewFactory(restart)

  let current = null
  let stopped = false

  const server = http.createServer(serve)

  server.on('error', (err) => fail(err))
  server.listen(HTTP_PORT, '127.0.0.1')

  start()

  const stop = () => {
    if (stopped) return
    stopped = true
    screen.blank()
    teardown()
    server.close()
  }

  Bare.on('exit', stop)

  return { stop, ui: screen.ui }

  function restart() {
    if (stopped) return
    teardown()
    start()
  }

  function teardown() {
    if (current === null) return
    current.destroy()
    current = null
  }

  async function start() {
    screen.blank()
    screen.url(null)
    screen.status('transcoding')
    log(`transcoding ${option}`)

    const mine = session(log, screen)

    current = mine

    try {
      await registerFormats()

      const path = samplePath(option)

      if (!fs.existsSync(path)) throw new Error(`sample not found: ${path}`)

      const ready = await mine.open(path)

      if (current !== mine) return

      if (ready) screen.url(STREAM_URL)
    } catch (err) {
      if (current === mine) fail(err)
    }
  }

  function fail(err) {
    log(`error ${err.message}`)
    screen.status('error')
  }

  async function serve(req, res) {
    const url = req.url.split('?')[0]
    const mine = current

    if (mine === null) {
      res.writeHead(503)
      res.end('Not ready')
      return
    }

    if (url === '/stream.m3u8') {
      const playlist = Buffer.from(mine.playlist())

      res.writeHead(200, {
        'Content-Type': 'application/vnd.apple.mpegurl',
        'Cache-Control': 'no-cache, no-store',
        'Content-Length': '' + playlist.length
      })
      res.write(playlist)
      res.end()
      return
    }

    if (url === '/init.mp4') {
      const init = mine.init()

      if (init === null) {
        res.writeHead(503)
        res.end('Not ready')
        return
      }

      res.writeHead(200, { 'Content-Type': 'video/mp4', 'Content-Length': '' + init.length })
      res.write(init)
      res.end()
      return
    }

    const match = url.match(/^\/segment(\d+)\.mp4$/)

    if (match !== null) {
      const index = parseInt(match[1], 10)
      const media = await mine.segment(index)

      if (media === null) {
        res.writeHead(404)
        res.end('Segment not available')
        return
      }

      res.writeHead(200, { 'Content-Type': 'video/mp4', 'Content-Length': '' + media.length })
      res.write(media)
      res.end()
      return
    }

    res.writeHead(404)
    res.end('Not found')
  }
}

function samplePath(name) {
  const asset = samples[name]

  if (asset === undefined) throw new Error(`unknown sample: ${name}`)

  return asset()
}

function registerFormats() {
  if (registry === null) registry = register()

  return registry
}

async function register() {
  const formatRegistry = await video.getFormatRegistry()
  const [codec, encoder] = ENCODERS[Bare.platform]

  formatRegistry.register('mp4', {
    video: {
      id: ffmpeg.constants.codecs[codec],
      format: ffmpeg.constants.pixelFormats.YUV420P,
      encoder
    },
    audio: {
      id: ffmpeg.constants.codecs.AAC,
      format: ffmpeg.constants.sampleFormats.FLTP,
      sampleRate: 48000,
      encoder: 'aac'
    },
    muxer: {
      movflags: 'frag_keyframe+empty_moov+default_base_moof'
    }
  })
}

// One transcoding session. The fMP4 output is split into an init segment and
// media segments, which the HTTP server hands out on demand. A session is torn
// down wholesale on stop or restart, so its state never leaks into the next.
function session(log, screen) {
  let transcoder = null
  let transcodeFinished = false
  let pulling = null
  let destroyed = false
  let failed = false
  let state = 'transcoding'
  let initSegment = null
  let segments = []
  let segmentDurations = []
  let mediaBytes = 0
  let parseBuffer = Buffer.alloc(0)
  let currentMoof = null
  const pendingWaiters = new Map()

  return { open, destroy, init: () => initSegment, playlist, segment }

  async function open(path) {
    transcoder = video(path).transcode({ format: 'mp4' })[Symbol.asyncIterator]()

    while (initSegment === null || segments.length < MIN_SEGMENTS) {
      const produced = await transcodeNext()

      if (!produced) break
    }

    if (initSegment === null) {
      if (!failed) {
        failed = true
        log('error no init segment')
        status('error')
      }

      return false
    }

    if (state === 'transcoding') status('streaming')

    return true
  }

  function destroy() {
    if (destroyed) return
    destroyed = true

    if (transcoder !== null) {
      transcoder.return()
      transcoder = null
    }

    resolveWaiters(null)
    initSegment = null
    segments = []
    segmentDurations = []
    parseBuffer = Buffer.alloc(0)
    currentMoof = null
  }

  function status(next) {
    state = next

    if (!destroyed) screen.status(next)
  }

  // Concurrent callers share one pull: a busy-retry on a pull already in
  // flight would spin the microtask queue and starve the transcoder's own I/O.
  function transcodeNext() {
    if (transcoder === null || transcodeFinished || destroyed) return Promise.resolve(false)
    if (pulling !== null) return pulling

    pulling = pull().finally(() => {
      pulling = null
    })

    return pulling
  }

  async function pull() {
    try {
      const { value, done } = await transcoder.next()

      if (destroyed) return false

      if (done) {
        transcodeFinished = true
        log(`done ${segments.length} segments`)
        status('done')
        resolveWaiters(null)
        return false
      }

      parseBoxes(value.buffer)

      return true
    } catch (err) {
      if (destroyed) return false

      transcodeFinished = true
      failed = true
      log(`error ${err.message}`)
      status('error')

      return false
    }
  }

  async function transcodeUntilSegment(index) {
    if (index < segments.length) return segments[index]
    if (transcodeFinished || destroyed) return null

    while (segments.length <= index && !transcodeFinished && !destroyed) {
      const produced = await transcodeNext()

      if (!produced && !transcodeFinished && !destroyed) {
        return new Promise((resolve) => {
          const waiters = pendingWaiters.get(index) || []
          waiters.push(resolve)
          pendingWaiters.set(index, waiters)
        })
      }
    }

    if (index < segments.length) return segments[index]

    return null
  }

  async function segment(index) {
    const media = await transcodeUntilSegment(index)

    if (media !== null) prefetch(index)

    return media
  }

  function prefetch(fromIndex) {
    const target = fromIndex + PREFETCH_AHEAD

    ;(async () => {
      while (segments.length <= target && !transcodeFinished && !destroyed) {
        await transcodeNext()
      }
    })()
  }

  function resolveWaiters(value) {
    for (const waiters of pendingWaiters.values()) {
      for (const resolve of waiters) resolve(value)
    }

    pendingWaiters.clear()
  }

  function parseBoxes(data) {
    parseBuffer = Buffer.concat([parseBuffer, Buffer.from(data)])

    while (parseBuffer.length >= 8) {
      const size = parseBuffer.readUInt32BE(0)
      if (size < 8 || parseBuffer.length < size) break

      const type = parseBuffer.slice(4, 8).toString('ascii')
      const box = parseBuffer.slice(0, size)
      parseBuffer = parseBuffer.slice(size)

      handleBox(type, box)
    }
  }

  function handleBox(type, box) {
    if (type === 'ftyp' || type === 'moov') {
      initSegment = initSegment === null ? box : Buffer.concat([initSegment, box])
      return
    }

    if (type === 'moof') {
      currentMoof = box
      return
    }

    if (type === 'mdat' && currentMoof !== null) {
      const media = Buffer.concat([currentMoof, box])
      const index = segments.length

      currentMoof = null
      segments.push(media)
      segmentDurations.push(1.0)
      mediaBytes += media.length

      log.stats({
        segments: segments.length,
        init: `${initSegment.length} B`,
        media: `${mediaBytes} B`
      })

      const waiters = pendingWaiters.get(index)

      if (waiters !== undefined) {
        for (const resolve of waiters) resolve(media)
        pendingWaiters.delete(index)
      }

      return
    }

    if (currentMoof !== null) currentMoof = Buffer.concat([currentMoof, box])
  }

  function playlist() {
    const lines = [
      '#EXTM3U',
      '#EXT-X-VERSION:7',
      '#EXT-X-TARGETDURATION:2',
      '#EXT-X-MEDIA-SEQUENCE:0',
      '#EXT-X-MAP:URI="/init.mp4"'
    ]

    for (let i = 0; i < segments.length; i++) {
      const duration = segmentDurations[i] || 1.0
      lines.push('#EXTINF:' + duration.toFixed(6) + ',')
      lines.push('/segment' + i + '.mp4')
    }

    if (transcodeFinished) lines.push('#EXT-X-ENDLIST')

    return lines.join('\n') + '\n'
  }
}
