const { StyleSheet } = require('bark')
const theme = require('./theme')

module.exports = StyleSheet.create({
  logs: {
    flexGrow: 0,
    flexShrink: 1,
    maxHeight: 120,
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
