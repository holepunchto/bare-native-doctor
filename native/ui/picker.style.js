const { StyleSheet } = require('bark')
const theme = require('./theme')

module.exports = StyleSheet.create({
  picker: {
    marginHorizontal: theme.pad.md,
    marginBottom: theme.gap.sm
  },
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.gap.md,
    paddingHorizontal: theme.pad.sm,
    paddingVertical: theme.gap.md,
    borderRadius: theme.radius,
    backgroundColor: theme.surface
  },
  label: {
    color: theme.text,
    fontSize: 16,
    fontWeight: '500'
  },
  caret: {
    color: theme.muted,
    fontSize: 12
  },
  menu: {
    marginTop: theme.gap.xs,
    maxHeight: 320,
    borderRadius: theme.radius,
    backgroundColor: theme.raised
  },
  hidden: {
    display: 'none'
  },
  menuContent: {
    padding: theme.gap.sm,
    gap: theme.gap.xs
  },
  item: {
    paddingHorizontal: theme.pad.sm,
    paddingVertical: theme.gap.sm,
    borderRadius: theme.radius
  },
  itemSelected: {
    backgroundColor: theme.accent
  },
  itemLabel: {
    color: theme.line,
    fontSize: 15
  },
  itemLabelSelected: {
    color: theme.text
  }
})
