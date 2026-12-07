const { StyleSheet } = require('bark')
const theme = require('../ui/theme')

module.exports = StyleSheet.create({
  peers: {
    paddingHorizontal: theme.pad.md,
    gap: theme.gap.sm
  },
  empty: {
    color: theme.muted,
    fontSize: theme.fontSize.base,
    textAlign: 'center',
    paddingVertical: theme.gap.xl
  },
  peer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.pad.sm,
    paddingVertical: theme.gap.md,
    borderRadius: theme.radius,
    backgroundColor: theme.card,
    borderWidth: 1,
    borderColor: theme.border
  },
  name: {
    color: theme.text,
    fontSize: theme.fontSize.lg,
    fontWeight: theme.fontWeight.medium
  },
  rssi: {
    color: theme.textDim,
    fontFamily: theme.mono,
    fontSize: theme.fontSize.md
  }
})
