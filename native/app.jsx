const { useMemo, useState } = require('react')
const { View } = require('bark')
const Button = require('./ui/button.jsx')
const Header = require('./ui/header.jsx')
const Logs = require('./ui/logs.jsx')
const Options = require('./ui/options.jsx')
const Picker = require('./ui/picker.jsx')
const Stats = require('./ui/stats.jsx')
const styles = require('./app.style')

const LINES = 200

module.exports = function App({ modules }) {
  const [selected, setSelected] = useState(modules[0])
  const [mode, setMode] = useState(modules[0].options[0] ?? null)
  const [values, setValues] = useState(null)
  const [lines, setLines] = useState([])
  const [session, setSession] = useState(null)

  const log = useMemo(() => {
    let id = 0

    const entry = (text) => ({ id: id++, text: String(text) })

    const log = (line) => {
      console.log(line)

      setLines((lines) => [...lines.slice(-(LINES - 1)), entry(line)])
    }

    log.replace = (line) => {
      console.log(line)

      setLines((lines) =>
        lines.length === 0 ? [entry(line)] : [...lines.slice(0, -1), entry(line)]
      )
    }

    log.stats = (stats) => {
      console.log(
        Object.entries(stats)
          .map(([key, value]) => `${key} ${value}`)
          .join(', ')
      )

      setValues(stats)
    }

    log.clear = () => {
      setLines([])
      setValues(null)
    }

    return log
  }, [])

  return (
    <View style={styles.root}>
      <Header title='Bare Doctor' subtitle={`${Bare.platform}-${Bare.arch}`} />
      <Picker items={modules} value={selected} onChange={select} />
      {selected.run !== undefined && (
        <Options values={selected.options} value={mode} onChange={pick} />
      )}
      <View style={{ flex: 1, overflow: 'hidden' }}>
        {session !== null ? session.ui : selected.ui}
      </View>
      <Stats values={values} />
      <Logs lines={lines} />
      {selected.run !== undefined && (
        <Button label={session !== null ? 'Stop' : 'Run'} onPress={toggle} />
      )}
    </View>
  )

  function pick(option) {
    setMode(option)
    reset()
  }

  function select(module) {
    setSelected(module)
    setMode(module.options[0] ?? null)
    reset()
  }

  function reset() {
    if (session !== null) {
      session.stop()
      setSession(null)
    }

    log.clear()
  }

  async function toggle() {
    if (session !== null) {
      session.stop()
      setSession(null)
      return
    }

    reset()

    try {
      const ran = await selected.run(log, mode)

      if (!ran) return log('done')

      setSession(ran)
    } catch (err) {
      log(`failed ${err.stack}`)
    }
  }
}
