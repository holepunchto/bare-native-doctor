const { StyleSheet } = require('bark')
const theme = require('./theme')

module.exports = StyleSheet.create({
  picker: {
    marginHorizontal: theme.pad.md,
    marginTop: theme.gap.md,
    marginBottom: theme.gap.sm
  },
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.pad.sm,
    paddingVertical: 13,
    borderRadius: theme.radius,
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.border
  },
  label: {
    color: theme.text,
    fontSize: 15,
    fontWeight: '500'
  },
  caret: {
    color: theme.muted,
    fontSize: 11
  },
  menu: {
    position: 'absolute',
    top: 56,
    left: 0,
    right: 0,
    maxHeight: 280,
    borderRadius: theme.radius,
    backgroundColor: theme.raised,
    borderWidth: 1,
    borderColor: theme.border,
    zIndex: 10
  },
  hidden: {
    display: 'none'
  },
  menuContent: {
    padding: theme.gap.xs,
    gap: 2
  },
  item: {
    paddingHorizontal: theme.pad.sm,
    paddingVertical: 11,
    borderRadius: theme.radiusSm
  },
  itemSelected: {
    backgroundColor: theme.selected
  },
  itemLabel: {
    color: theme.textDim,
    fontSize: 14
  },
  itemLabelSelected: {
    color: theme.text,
    fontWeight: '500'
  }
})
