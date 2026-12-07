const { StyleSheet } = require('bark')
const theme = require('./theme')

module.exports = StyleSheet.create({
  logs: {
    flex: 1,
    backgroundColor: theme.console
  },
  content: {
    padding: theme.pad.sm,
    gap: 3
  },
  line: {
    color: theme.muted,
    fontFamily: theme.mono,
    fontSize: theme.fontSize.sm,
    lineHeight: theme.lineHeight.sm
  }
})
