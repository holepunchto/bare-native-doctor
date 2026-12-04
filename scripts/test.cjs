// Runs the native tests on a device.
//
// `bark test` forwards the found device object to bare-native-test, which
// expects its name, so the tests run here until upstream catches up.
const path = require('path')
const { find } = require('bare-device')
const run = require('bare-native-test')
const entry = require('../node_modules/bark/lib/entry.js')
const transforms = require('../node_modules/bark/lib/transforms.js')

const config = require('../bark.config.js')

main().catch((err) => {
  console.error(err.stack)
  process.exit(1)
})

async function main() {
  const base = path.join(__dirname, '..')

  const [, , platform = 'android', name = null] = process.argv

  const device = await find({ platform, name })

  const options = config({
    platform: device.platform,
    hosts: [device.host],
    mode: 'test',
    device
  })

  const { ok } = await run(entry(base, path.join(base, 'test/index.jsx'), 'test'), {
    base,
    platform: device.platform,
    device: device.name,
    out: path.join(base, 'out', 'test'),
    build: {
      ...(options.build[device.platform] || {}),
      transforms: transforms({ transforms: [] })
    }
  })

  if (!ok) process.exitCode = 1
}
