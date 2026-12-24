// Beacon and LWP3 are not tried on Windows yet, so they are left out.
module.exports = [
  require('./os'),
  require('./bluetooth'),
  require('./videocapture'),
  require('./videoconverter')
]
