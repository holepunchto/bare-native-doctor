# POC: drive over TCP on iOS

Goal: prove the UI driver works on a real iPhone over USB.

## Done (Linux side)

- [x] `native/drive.js` listens on `127.0.0.1:9222` (TCP) on every platform, plus the Unix socket `/tmp/bare-doctor.sock` on desktop. Verified on Linux.
- [x] Drive forced on for iOS in `native/index.jsx` (POC only, never merge: production gate is the `--debug` flag).
- [x] Host bridge verified: `usbmuxd` + `iproxy 9222:9222` reaches the iPhone (XR test, iOS 18.7.12); it refuses the connection because nothing listens yet. The whole chain works except the app.

## Done (Mac side)

- [x] iPhone XR plugged into the Mac: `npm install && npx bark run --platform ios --device "iPhone XR test" -- --debug`. `--device` takes the device name, not the UDID. First launch needs the developer profile trusted on the phone (Settings > General > VPN & Device Management).
- [x] The bark console shows `drive listening on 127.0.0.1:9222` with `--debug` alone: `Bare.argv` gets the flag through `devicectl`, so the iOS force is dropped from `native/index.jsx`.
- [x] `iproxy 9223:9222 -u <udid>` on the Mac, then `(echo texts; sleep 2) | nc 127.0.0.1 9223` answers with the screen texts. No Linux box needed.
- [x] `tap Run` answers `ok` and the OS module starts; `texts` shows the samples. `type` answers `error: no text input` as the screen has none.
- [x] Fixed: a client that closes before the reply (`echo texts | nc`) crashed the app with an uncaught `ECONNRESET`. The socket now has an `error` handler.

## After the POC

- [ ] Decide the production switch for mobile (flag vs build mode).
- [ ] Extract the core (tap/type/texts) into a lib, transport-agnostic.
- [ ] Drop this file before any merge.
