const { StyleSheet } = require('bark')
const theme = require('./theme')

module.exports = StyleSheet.create({
  logs: {
    flex: 1,
    backgroundColor: theme.console,
    borderTopWidth: 1,
    borderTopColor: theme.border
  },
  content: {
    padding: theme.pad.sm,
    gap: 3
  },
  line: {
    color: theme.muted,
    fontFamily: theme.mono,
    fontSize: 12,
    lineHeight: 18
  }
})
