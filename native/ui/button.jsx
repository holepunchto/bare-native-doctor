const { Pressable, Text, View } = require('bark')
const styles = require('./button.style')

module.exports = function Button({ label, onPress }) {
  return (
    <View style={styles.footer}>
      <Pressable style={styles.button} onPress={onPress}>
        <Text style={styles.label}>{label}</Text>
      </Pressable>
    </View>
  )
}
