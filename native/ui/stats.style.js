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
    paddingHorizontal: theme.pad.sm,
    paddingVertical: 11,
    borderRadius: theme.radius,
    backgroundColor: theme.card,
    borderWidth: 1,
    borderColor: theme.border
  },
  key: {
    color: theme.textDim,
    fontSize: 13
  },
  value: {
    color: theme.text,
    fontFamily: theme.mono,
    fontSize: 14,
    fontWeight: '500'
  }
})
