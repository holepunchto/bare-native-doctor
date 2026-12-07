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
    paddingVertical: theme.pad.sm,
    borderRadius: theme.radius,
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.border
  },
  label: {
    color: theme.text,
    fontSize: theme.fontSize.lg,
    fontWeight: theme.fontWeight.medium
  },
  caret: {
    color: theme.muted,
    fontSize: theme.fontSize.xs
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0
  },
  menu: {
    position: 'absolute',
    left: theme.pad.md,
    right: theme.pad.md,
    maxHeight: 280,
    borderRadius: theme.radius,
    backgroundColor: theme.raised,
    borderWidth: 1,
    borderColor: theme.border
  },
  menuContent: {
    padding: theme.gap.xs,
    gap: 2
  },
  item: {
    paddingHorizontal: theme.pad.sm,
    paddingVertical: theme.gap.sm,
    borderRadius: theme.radiusSm
  },
  itemSelected: {
    backgroundColor: theme.selected
  },
  itemLabel: {
    color: theme.textDim,
    fontSize: theme.fontSize.base
  },
  itemLabelSelected: {
    color: theme.text,
    fontWeight: theme.fontWeight.medium
  }
})
