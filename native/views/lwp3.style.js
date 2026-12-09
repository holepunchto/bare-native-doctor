const { StyleSheet } = require('bark')
const theme = require('../ui/theme')

module.exports = StyleSheet.create({
  lwp3: {
    flex: 1,
    alignItems: 'center',
    gap: theme.gap.sm,
    paddingHorizontal: theme.pad.md,
    paddingVertical: theme.gap.sm
  },
  status: {
    color: theme.text,
    fontSize: theme.fontSize.xl,
    fontWeight: theme.fontWeight.semibold
  },
  detail: {
    color: theme.textDim,
    fontSize: theme.fontSize.base
  },
  error: {
    color: '#ef4444',
    fontSize: theme.fontSize.base,
    textAlign: 'center'
  },
  connect: {
    paddingHorizontal: theme.pad.lg,
    paddingVertical: theme.pad.sm,
    borderRadius: theme.radius,
    backgroundColor: theme.accent
  },
  connectLabel: {
    color: theme.onAccent,
    fontSize: theme.fontSize.lg,
    fontWeight: theme.fontWeight.semibold
  },
  speeds: {
    flexDirection: 'row',
    gap: theme.gap.xs
  },
  pill: {
    paddingHorizontal: theme.pad.sm,
    paddingVertical: theme.gap.sm,
    borderRadius: theme.radiusPill,
    backgroundColor: theme.raised
  },
  pillSelected: {
    backgroundColor: theme.accent
  },
  pillLabel: {
    color: theme.text,
    fontSize: theme.fontSize.base,
    fontWeight: theme.fontWeight.semibold
  },
  pillLabelSelected: {
    color: theme.onAccent
  },
  pad: {
    alignItems: 'center'
  },
  padRow: {
    flexDirection: 'row',
    justifyContent: 'center'
  },
  padButton: {
    width: 64,
    height: 64,
    margin: theme.gap.xs,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius,
    backgroundColor: theme.raised
  },
  padStop: {
    backgroundColor: '#3b2430'
  },
  padLabel: {
    color: theme.text,
    fontSize: theme.fontSize.base,
    fontWeight: theme.fontWeight.semibold
  },
  disabled: {
    opacity: 0.3
  },
  dots: {
    flexDirection: 'row',
    gap: theme.gap.sm
  },
  dot: {
    width: 28,
    height: 28,
    borderRadius: 14
  },
  off: {
    paddingHorizontal: theme.pad.md,
    paddingVertical: theme.gap.xs
  },
  offLabel: {
    color: theme.textDim,
    fontSize: theme.fontSize.base
  }
})
