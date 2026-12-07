const { StyleSheet } = require('bark')
const theme = require('../ui/theme')

module.exports = StyleSheet.create({
  chat: {
    flex: 1
  },
  messages: {
    flex: 1
  },
  content: {
    gap: theme.gap.sm,
    paddingHorizontal: theme.pad.md,
    paddingVertical: theme.gap.md
  },
  message: {
    alignSelf: 'flex-start',
    maxWidth: '78%',
    paddingHorizontal: theme.pad.sm,
    paddingVertical: theme.pad.xs,
    borderRadius: theme.radius,
    backgroundColor: theme.card,
    borderWidth: 1,
    borderColor: theme.border
  },
  mine: {
    alignSelf: 'flex-end',
    backgroundColor: theme.accentDim,
    borderColor: theme.accentDim
  },
  text: {
    color: theme.text,
    fontSize: theme.fontSize.lg,
    lineHeight: theme.lineHeight.md
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.gap.sm,
    paddingHorizontal: theme.pad.md,
    paddingVertical: theme.gap.sm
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
  send: {
    paddingHorizontal: theme.pad.md,
    paddingVertical: theme.gap.sm,
    borderRadius: theme.radius,
    backgroundColor: theme.accent
  },
  sendLabel: {
    color: theme.onAccent,
    fontSize: theme.fontSize.base,
    fontWeight: theme.fontWeight.semibold
  }
})
