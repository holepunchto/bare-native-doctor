const { StyleSheet } = require('bark')
const theme = require('../ui/theme')

module.exports = StyleSheet.create({
  beacon: {
    flex: 1
  },
  content: {
    gap: theme.gap.sm,
    paddingHorizontal: theme.pad.md,
    paddingBottom: theme.gap.xl
  },
  status: {
    color: theme.text,
    fontSize: theme.fontSize.xl,
    fontWeight: theme.fontWeight.semibold,
    textAlign: 'center'
  },
  detail: {
    color: theme.muted,
    fontSize: theme.fontSize.sm,
    textAlign: 'center'
  },
  serving: {
    color: theme.accent,
    fontSize: theme.fontSize.sm,
    textAlign: 'center'
  },
  error: {
    color: '#ef4444',
    fontSize: theme.fontSize.base,
    textAlign: 'center'
  },
  card: {
    gap: theme.gap.sm,
    padding: theme.pad.sm,
    borderRadius: theme.radius,
    backgroundColor: theme.card,
    borderWidth: 1,
    borderColor: theme.border
  },
  label: {
    color: theme.textDim,
    fontSize: theme.fontSize.sm
  },
  key: {
    color: theme.accent,
    fontFamily: theme.mono,
    fontSize: theme.fontSize.xs
  },
  block: {
    color: theme.text,
    fontSize: theme.fontSize.base
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: theme.gap.sm
  },
  button: {
    paddingHorizontal: theme.pad.md,
    paddingVertical: theme.gap.sm,
    borderRadius: theme.radius,
    backgroundColor: theme.accent
  },
  danger: {
    backgroundColor: theme.muted
  },
  disabled: {
    opacity: 0.4
  },
  buttonLabel: {
    color: theme.onAccent,
    fontSize: theme.fontSize.base,
    fontWeight: theme.fontWeight.semibold
  },
  inputRow: {
    flexDirection: 'row',
    gap: theme.gap.sm
  },
  input: {
    flex: 1,
    color: theme.text,
    fontSize: theme.fontSize.lg,
    paddingHorizontal: theme.pad.sm,
    paddingVertical: theme.gap.sm,
    borderRadius: theme.radius,
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.border
  },
  write: {
    paddingHorizontal: theme.pad.md,
    paddingVertical: theme.gap.sm,
    borderRadius: theme.radius,
    backgroundColor: theme.accent
  },
  writeLabel: {
    color: theme.onAccent,
    fontSize: theme.fontSize.base,
    fontWeight: theme.fontWeight.semibold
  },
  back: {
    alignSelf: 'center',
    paddingVertical: theme.gap.sm
  },
  backLabel: {
    color: theme.accent,
    fontSize: theme.fontSize.base
  }
})
