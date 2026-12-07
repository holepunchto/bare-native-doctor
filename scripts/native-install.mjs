import { existsSync } from 'fs'
import { find } from 'bare-device'

const [platform = 'android', file] = process.argv.slice(2)
const hosts = {
  ios: 'out/ios/Bare Doctor.app',
  android: 'out/android/Bare Doctor.apk'
}

if (platform in hosts === false) {
  throw new Error(`No ${platform} platform. Use ${Object.keys(hosts).join(' or ')}.`)
}

const artifact = file || hosts[platform]

if (existsSync(artifact) === false) {
  throw new Error(`No app built: ${artifact}`)
}

const device = await find({ platform })

await device.install(artifact, { grant: true })

const running = await device.launch(artifact, { activate: true, stdio: 'inherit' })

const { code } = await running.exited

process.exitCode = code ?? 0
