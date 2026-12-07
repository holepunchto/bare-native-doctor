const { StyleSheet } = require('bark')
const theme = require('./theme')

module.exports = StyleSheet.create({
  stats: {
    paddingHorizontal: theme.pad.md,
    gap: theme.gap.sm
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.gap.md,
    paddingHorizontal: theme.pad.sm,
    paddingVertical: theme.gap.sm,
    borderRadius: theme.radius,
    backgroundColor: theme.card
  },
  key: {
    color: theme.muted,
    fontSize: 14
  },
  value: {
    color: theme.text,
    fontFamily: theme.mono,
    fontSize: 15
  }
})
