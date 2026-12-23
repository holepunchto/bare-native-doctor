const { render, Window } = require('bark')
const App = require('./app.jsx')
const drive = require('./lib/drive')

const modules = require('#modules')

const window = new Window(420, 760)

if (Bare.argv.includes('--debug')) drive.listen(window)

render(<App modules={modules} />, window, { module })

window.show()
