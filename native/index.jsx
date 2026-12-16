const { render, Window } = require('bark')
const App = require('./app.jsx')

const modules = require('#modules')

const window = new Window(420, 760)

render(<App modules={modules} />, window, { module })

window.show()
