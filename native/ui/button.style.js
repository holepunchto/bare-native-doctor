const { StyleSheet } = require('bark')
const theme = require('./theme')

module.exports = StyleSheet.create({
  footer: {
    padding: theme.pad.md
  },
  button: {
    alignItems: 'center',
    paddingVertical: theme.gap.md,
    borderRadius: theme.radius,
    backgroundColor: theme.accent
  },
  label: {
    color: theme.text,
    fontSize: 16,
    fontWeight: '500'
  }
})
