const { Text, View } = require('bark')
const styles = require('./stats.style')

module.exports = function Stats({ values }) {
  if (values === null) return null

  return (
    <View style={styles.stats}>
      {Object.entries(values).map(([key, value]) => (
        <View key={key} style={styles.row}>
          <Text style={styles.key}>{key}</Text>
          <Text style={styles.value}>{String(value)}</Text>
        </View>
      ))}
    </View>
  )
}
