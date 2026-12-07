const { StyleSheet } = require('bark')
const theme = require('./theme')

module.exports = StyleSheet.create({
  footer: {
    paddingHorizontal: theme.pad.md,
    paddingVertical: theme.gap.md
  },
  button: {
    alignItems: 'center',
    paddingVertical: theme.pad.sm,
    borderRadius: theme.radius,
    backgroundColor: theme.accent
  },
  label: {
    color: theme.onAccent,
    fontSize: theme.fontSize.xl,
    fontWeight: theme.fontWeight.semibold,
    letterSpacing: theme.letterSpacing.normal
  }
})
