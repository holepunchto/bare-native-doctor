const { StyleSheet } = require('bark')
const theme = require('./theme')

module.exports = StyleSheet.create({
  logs: {
    flex: 1,
    backgroundColor: theme.console
  },
  content: {
    padding: theme.pad.md,
    gap: theme.gap.xs
  },
  line: {
    color: theme.line,
    fontFamily: theme.mono,
    fontSize: 13
  }
})
