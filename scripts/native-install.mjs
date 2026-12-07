import { existsSync } from 'bare-fs'
import { find } from 'bare-device'

const [platform = 'android', name = null] = Bare.argv.slice(2)
const hosts = {
  ios: 'out/ios/Bare Doctor.app',
  android: 'out/android/Bare Doctor.apk'
}

if (platform in hosts === false) {
  throw new Error(`No ${platform} platform. Use ${Object.keys(hosts).join(' or ')}.`)
}

const artifact = hosts[platform]

if (existsSync(artifact) === false) {
  throw new Error(`No app built: ${artifact}`)
}

const device = await find({ platform, name })

await device.install(artifact, { grant: true })

const running = await device.launch(artifact, { activate: true, stdio: 'inherit' })

await running.exited
