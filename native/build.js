const { execFileSync } = require('child_process')
const { createHash } = require('crypto')
const { existsSync, readFileSync } = require('fs')

const PROFILE = 'ios.mobileprovision'
const KEYSTORE = 'keystore.jks'

const apple = host().startsWith('ios')

process.env.BUILD_NUMBER = readFileSync('native/build-number', 'utf8').trim()

module.exports = {
  name: 'Bare Doctor',
  identifier: process.env.IDENTIFIER || 'to.holepunch.bare.native.doctor.dev',
  runtime: 'bare-native/runtime',
  infoPlist: 'native/Info.plist',
  androidManifest: 'native/AndroidManifest.xml',
  ...(apple ? signWithProfile() : signWithKeystore())
}

function host() {
  const index = process.argv.indexOf('--host')

  return index === -1 ? '' : process.argv[index + 1]
}

function signWithKeystore() {
  if (!existsSync(KEYSTORE)) return {}

  return {
    sign: true,
    keystore: KEYSTORE,
    keystoreKey: process.env.KEYSTORE_KEY,
    keystorePassword: `pass:${process.env.KEYSTORE_PASSWORD}`
  }
}

function signWithProfile() {
  if (!existsSync(PROFILE)) return {}

  const profile = execFileSync('security', ['cms', '-D', '-i', PROFILE])
  const team = plist(profile, 'ApplicationIdentifierPrefix.0')
  const identifier = plist(profile, 'Entitlements.application-identifier').slice(team.length + 1)

  if (identifier === '*') throw new Error('Identifier required')

  return {
    identifier,
    sign: true,
    identity: signingIdentity(profile),
    provisioningProfile: PROFILE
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
