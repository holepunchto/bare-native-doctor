# POC: drive over TCP on iOS

Goal: prove the UI driver works on a real iPhone over USB.

## Done (Linux side)

- [x] `native/drive.js` listens on `127.0.0.1:9222` (TCP) on every platform, plus the Unix socket `/tmp/bare-doctor.sock` on desktop. Verified on Linux.
- [x] Drive forced on for iOS in `native/index.jsx` (POC only, never merge: production gate is the `--debug` flag).
- [x] Host bridge verified: `usbmuxd` + `iproxy 9222:9222` reaches the iPhone (XR test, iOS 18.7.12); it refuses the connection because nothing listens yet. The whole chain works except the app.

## Todo (Mac side)

- [ ] iPhone plugged into the Mac: `npm install && bark run --platform ios -- --debug`
- [ ] Check the bark console for `drive listening on 127.0.0.1:9222`. If it shows, `Bare.argv` got the flag through `devicectl` and the POC gate can be dropped.
- [ ] Keep the app in the foreground, replug the iPhone into the Linux box, run:
  `iproxy 9222:9222` then `echo texts | nc 127.0.0.1 9222`
- [ ] If that answers, drive it for real: `tap`, `type`, `texts` through the cable.

## After the POC

- [ ] Decide the production switch for mobile (flag vs build mode).
- [ ] Extract the core (tap/type/texts) into a lib, transport-agnostic.
- [ ] Drop this file and the iOS force before any merge.
