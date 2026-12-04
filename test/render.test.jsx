const { mount, screen, test } = require('bark/test')
const App = require('../native/app.jsx')
const modules = [require('../native/modules/os'), require('../native/modules/bluetooth')]

test('app mounts', async (t) => {
  await mount(t, <App modules={modules} />)

  t.ok(screen.getByText('Bare Doctor'), 'shell renders')
  t.ok(screen.getByText('OS'), 'picker shows the module')
})
