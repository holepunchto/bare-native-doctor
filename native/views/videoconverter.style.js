const { StyleSheet } = require('bark')
const theme = require('../ui/theme')

module.exports = StyleSheet.create({
  videoconverter: {
    flex: 1,
    gap: theme.gap.sm,
    paddingHorizontal: theme.pad.md
  },
  player: {
    flex: 1,
    backgroundColor: theme.console,
    borderRadius: theme.radius
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  status: {
    color: theme.text,
    fontSize: theme.fontSize.lg
  },
  restart: {
    paddingHorizontal: theme.pad.md,
    paddingVertical: theme.gap.sm,
    borderRadius: theme.radius,
    backgroundColor: theme.accent
  },
  restartLabel: {
    color: theme.onAccent,
    fontSize: theme.fontSize.base,
    fontWeight: theme.fontWeight.semibold
  },
  notice: {
    color: theme.muted,
    fontSize: theme.fontSize.base,
    textAlign: 'center',
    paddingVertical: theme.gap.xl
  }
})
