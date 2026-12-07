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
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: theme.radius,
    borderBottomLeftRadius: theme.radiusSm,
    backgroundColor: theme.card,
    borderWidth: 1,
    borderColor: theme.border
  },
  mine: {
    alignSelf: 'flex-end',
    backgroundColor: theme.accentDim,
    borderColor: theme.accentDim,
    borderBottomLeftRadius: theme.radius,
    borderBottomRightRadius: theme.radiusSm
  },
  text: {
    color: theme.text,
    fontSize: 15,
    lineHeight: 21
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.gap.sm,
    paddingHorizontal: theme.pad.md,
    paddingVertical: theme.gap.sm,
    borderTopWidth: 1,
    borderTopColor: theme.border
  },
  input: {
    flex: 1,
    color: theme.text,
    fontSize: 15,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: theme.radius,
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.border
  },
  send: {
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: theme.radius,
    backgroundColor: theme.accent
  },
  sendLabel: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600'
  }
})
