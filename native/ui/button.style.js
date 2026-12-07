const { StyleSheet } = require('bark')
const theme = require('./theme')

module.exports = StyleSheet.create({
  footer: {
    paddingHorizontal: theme.pad.md,
    paddingVertical: theme.gap.md
  },
  button: {
    alignItems: 'center',
    paddingVertical: 14,
    borderRadius: theme.radius,
    backgroundColor: theme.accent
  },
  label: {
    color: theme.onAccent,
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: 0.1
  }
})
