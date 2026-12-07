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
    fontSize: 20,
    fontWeight: '500'
  },
  subtitle: {
    color: theme.muted,
    fontSize: 13
  }
})
