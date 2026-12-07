const { StyleSheet } = require('bark')
const theme = require('../ui/theme')

module.exports = StyleSheet.create({
  chat: {
    flex: 1,
    gap: 8
  },
  messages: {
    flex: 1
  },
  content: {
    gap: 6,
    paddingVertical: 8
  },
  message: {
    alignSelf: 'flex-start',
    maxWidth: '80%',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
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
    gap: 8
  },
  input: {
    flex: 1,
    color: theme.text,
    fontSize: 15,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: theme.surface
  },
  send: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: theme.accent
  },
  sendLabel: {
    color: theme.text,
    fontSize: 15,
    fontWeight: 'bold'
  }
})
