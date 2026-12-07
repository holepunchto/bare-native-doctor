const { StyleSheet } = require('bark')
const theme = require('../ui/theme')

module.exports = StyleSheet.create({
  chat: {
    flex: 1,
    gap: theme.gap.sm
  },
  messages: {
    flex: 1
  },
  content: {
    gap: theme.gap.sm,
    paddingVertical: theme.gap.sm
  },
  message: {
    alignSelf: 'flex-start',
    maxWidth: '80%',
    paddingHorizontal: theme.pad.sm,
    paddingVertical: theme.gap.sm,
    borderRadius: theme.radius,
    backgroundColor: theme.card
  },
  mine: {
    alignSelf: 'flex-end',
    backgroundColor: theme.accent
  },
  text: {
    color: theme.text,
    fontSize: 15
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.gap.sm
  },
  input: {
    flex: 1,
    color: theme.text,
    fontSize: 15,
    paddingHorizontal: theme.pad.sm,
    paddingVertical: theme.gap.sm,
    borderRadius: theme.radius,
    backgroundColor: theme.surface
  },
  send: {
    paddingHorizontal: theme.pad.md,
    paddingVertical: theme.gap.sm,
    borderRadius: theme.radius,
    backgroundColor: theme.accent
  },
  sendLabel: {
    color: theme.text,
    fontSize: 15,
    fontWeight: '500'
  }
})
