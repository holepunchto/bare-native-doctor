const { Pressable, Text, View } = require('bark')
const styles = require('./options.style')

module.exports = function Options({ values, value, onChange }) {
  return (
    <View style={styles.options}>
      {values.map((option) => (
        <Pressable
          key={option}
          style={[styles.option, option === value && styles.optionSelected]}
          onPress={() => onChange(option)}
        >
          <Text style={[styles.label, option === value && styles.labelSelected]}>{option}</Text>
        </Pressable>
      ))}
    </View>
  )
}
