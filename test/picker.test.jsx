const { mount, pointer, screen, test } = require('bark/test')
const App = require('../native/app.jsx')
const modules = [require('../native/modules/os'), require('../native/modules/bluetooth')]

test('picker selects bluetooth', async (t) => {
  await mount(t, <App modules={modules} />)

  await pointer(t).tap(screen.getByText('OS'))
  await pointer(t).tap(screen.getByText('Bluetooth'))

  t.ok(screen.getByText('scan'), 'scan option shows')
})
