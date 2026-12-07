const { StyleSheet } = require('bark')
const theme = require('../ui/theme')

module.exports = StyleSheet.create({
  peers: {
    paddingHorizontal: theme.pad.md,
    gap: theme.gap.sm
  },
  empty: {
    color: theme.muted,
    fontSize: 14,
    paddingVertical: theme.gap.sm
  },
  peer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.gap.md,
    paddingHorizontal: theme.pad.sm,
    paddingVertical: theme.gap.sm,
    borderRadius: theme.radius,
    backgroundColor: theme.card
  },
  name: {
    color: theme.text,
    fontSize: 15
  },
  rssi: {
    color: theme.muted,
    fontFamily: theme.mono,
    fontSize: 13
  }
})
