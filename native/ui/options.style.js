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
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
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
    fontSize: 13,
    fontWeight: '500'
  },
  labelSelected: {
    color: theme.accent
  }
})
