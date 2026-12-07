const { StyleSheet } = require('bark')
const theme = require('./theme')

module.exports = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.pad.md,
    paddingVertical: theme.gap.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.border
  },
  title: {
    color: theme.text,
    fontSize: 22,
    fontWeight: '600',
    letterSpacing: -0.3
  },
  subtitle: {
    color: theme.muted,
    fontSize: 12,
    fontFamily: theme.mono,
    letterSpacing: 0.2
  }
})
