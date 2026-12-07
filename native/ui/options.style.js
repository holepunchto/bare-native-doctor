const { StyleSheet } = require('bark')
const theme = require('./theme')

module.exports = StyleSheet.create({
  options: {
    flexDirection: 'row',
    gap: theme.gap.sm,
    paddingHorizontal: theme.pad.md,
    paddingBottom: theme.gap.md
  },
  option: {
    paddingHorizontal: theme.pad.sm,
    paddingVertical: theme.gap.sm,
    borderRadius: theme.radiusPill,
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.border
  },
  optionSelected: {
    backgroundColor: theme.selected,
    borderColor: theme.accentDim
  },
  label: {
    color: theme.textDim,
    fontSize: theme.fontSize.md,
    fontWeight: theme.fontWeight.medium
  },
  labelSelected: {
    color: theme.accent
  }
})
