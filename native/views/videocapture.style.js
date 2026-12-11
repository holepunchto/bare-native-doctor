const { StyleSheet } = require('bark')
const theme = require('../ui/theme')

module.exports = StyleSheet.create({
  capture: {
    flex: 1,
    paddingHorizontal: theme.pad.md,
    gap: theme.gap.sm
  },
  waiting: {
    height: 180,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius,
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.border
  },
  empty: {
    color: theme.muted,
    fontSize: theme.fontSize.base
  },
  preview: {
    flex: 1,
    width: '100%',
    resizeMode: 'contain',
    borderRadius: theme.radius,
    borderWidth: 1,
    borderColor: theme.border
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  toggle: {
    paddingHorizontal: theme.pad.md,
    paddingVertical: theme.gap.sm,
    borderRadius: theme.radius,
    backgroundColor: theme.accent
  },
  toggleLabel: {
    color: theme.onAccent,
    fontSize: theme.fontSize.base,
    fontWeight: theme.fontWeight.semibold
  },
  size: {
    color: theme.textDim,
    fontFamily: theme.mono,
    fontSize: theme.fontSize.md
  }
})
