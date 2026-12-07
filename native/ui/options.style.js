const { StyleSheet } = require('bark')
const theme = require('./theme')

module.exports = StyleSheet.create({
  options: {
    flexDirection: 'row',
    gap: theme.gap.sm,
    paddingHorizontal: theme.pad.md,
    paddingBottom: theme.gap.sm
  },
  option: {
    paddingHorizontal: theme.pad.sm,
    paddingVertical: theme.gap.xs,
    borderRadius: theme.radius,
    backgroundColor: theme.surface
  },
  optionSelected: {
    backgroundColor: theme.selected
  },
  label: {
    color: theme.muted,
    fontSize: 14
  },
  labelSelected: {
    color: theme.text
  }
})
