const { afterAnimationFrame, mount, pointer, screen, test } = require('bark/test')
const App = require('../native/app.jsx')
const modules = [require('../native/modules/os')]

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function pollFor(t, pattern, retries = 50) {
  for (let i = 0; i < retries; i++) {
    const [found] = screen.getAllByText(pattern)

    if (found !== undefined) return found

    await wait(100)
  }

  throw new Error(`no text matching ${pattern}`)
}

test('os module samples and stops', async (t) => {
  await mount(t, <App modules={modules} />)

  t.ok(screen.getByText('Bare Doctor'), 'shell renders')

  await pointer(t).tap(screen.getByText('Run'))
  await pollFor(t, 'Stop')
  await pollFor(t, 'threads')

  await pointer(t).tap(screen.getByText('Stop'))

  t.ok(await pollFor(t, 'Run'), 'run stops')
})
