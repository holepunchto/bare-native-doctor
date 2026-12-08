const { render, Window } = require('bark')
const App = require('./app.jsx')

const modules = [
  require('./modules/os'),
  require('./modules/bluetooth'),
  require('./modules/videocapture'),
  require('./modules/videoconverter')
]

const window = new Window(420, 760)

render(<App modules={modules} />, window, { module })

window.show()
