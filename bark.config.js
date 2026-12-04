const { execFileSync } = require('child_process')
const { createHash } = require('crypto')
const { existsSync, readFileSync } = require('fs')
const path = require('path')

const PROFILE = 'ios.mobileprovision'
const KEYSTORE = 'keystore.jks'

module.exports = ({ platform }) => {
  process.env.BUILD_NUMBER = readFileSync(root('native/build-number'), 'utf8').trim()

  return {
    name: 'Bare Doctor',
    identifier: process.env.IDENTIFIER || 'to.holepunch.bare.native.doctor.dev',
    entry: 'native/index.jsx',
    runtime: 'bare-native/runtime',
    // Internal JSX requires are explicit, so each module reads like JavaScript.
    build: {
      ...(platform === 'ios' ? iosBuild() : platform === 'android' ? androidBuild() : {})
    }
  }
}

function root(file) {
  return path.join(__dirname, file)
}

function iosBuild() {
  return {
    infoPlist: root('native/Info.plist'),
    ...profileSigning()
  }
}

function profileSigning() {
  if (!existsSync(PROFILE)) return {}

  const profile = execFileSync('security', ['cms', '-D', '-i', PROFILE])
  const team = plist(profile, 'ApplicationIdentifierPrefix.0')
  const identifier = plist(profile, 'Entitlements.application-identifier').slice(team.length + 1)

  if (identifier === '*') throw new Error('Identifier required')

  return {
    sign: true,
    identifier,
    applicationIdentity: signingIdentity(profile),
    provisioningProfile: PROFILE
  }
}

function androidBuild() {
  return {
    manifest: root('native/AndroidManifest.xml'),
    ...keystoreSigning()
  }
}

function keystoreSigning() {
  if (!existsSync(root(KEYSTORE))) return {}

  if (process.env.KEYSTORE_PASSWORD === undefined) throw new Error('KEYSTORE_PASSWORD required')

  return {
    sign: true,
    keystore: root(KEYSTORE),
    keystoreKey: process.env.KEYSTORE_KEY,
    keystorePassword: process.env.KEYSTORE_PASSWORD
  }
}

function plist(profile, key) {
  return execFileSync('plutil', ['-extract', key, 'raw', '-o', '-', '-'], { input: profile })
    .toString()
    .trim()
}

function signingIdentity(profile) {
  const identities = execFileSync('security', ['find-identity', '-v', '-p', 'codesigning'])

  for (let i = 0; ; i++) {
    let certificate

    try {
      certificate = plist(profile, `DeveloperCertificates.${i}`)
    } catch {
      throw new Error(`No identity in the keychain matches ${PROFILE}`)
    }

    const fingerprint = createHash('sha1')
      .update(Buffer.from(certificate, 'base64'))
      .digest('hex')
      .toUpperCase()

    const found = identities.toString().match(new RegExp(`${fingerprint} "([^"]+)"`))

    if (found !== null) return found[1]
  }
}
