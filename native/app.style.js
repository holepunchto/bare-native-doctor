const { StyleSheet } = require('bark')
const theme = require('./ui/theme')

module.exports = StyleSheet.create({
  root: {
    flex: 1,
    gap: theme.gap.md,
    paddingTop: 'env(safe-area-inset-top)',
    paddingBottom: 'env(safe-area-inset-bottom)',
    backgroundColor: theme.background
  }
})
