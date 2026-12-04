const { useLayoutEffect, useRef } = require('react')
const { ScrollView, Text } = require('bark')
const styles = require('./logs.style')

module.exports = function Logs({ lines }) {
  const ref = useRef(null)

  useLayoutEffect(() => {
    if (ref.current) ref.current.contentOffset = { y: Number.MAX_SAFE_INTEGER }
  }, [lines])

  return (
    <ScrollView ref={ref} style={styles.logs} contentStyle={styles.content}>
      {lines.map((entry) => (
        <Text key={entry.id} style={styles.line}>
          {entry.text}
        </Text>
      ))}
    </ScrollView>
  )
}
