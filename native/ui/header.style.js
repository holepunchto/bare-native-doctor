const { StyleSheet } = require('bark')
const theme = require('./theme')

module.exports = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.pad.md,
    paddingVertical: theme.gap.md
  },
  title: {
    color: theme.text,
    fontSize: theme.fontSize.title,
    fontWeight: theme.fontWeight.semibold,
    letterSpacing: theme.letterSpacing.tight
  },
  subtitle: {
    color: theme.muted,
    fontSize: theme.fontSize.sm,
    fontFamily: theme.mono,
    letterSpacing: theme.letterSpacing.wide
  }
})
