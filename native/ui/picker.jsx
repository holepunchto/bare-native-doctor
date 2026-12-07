const { useState } = require('react')
const { Pressable, ScrollView, Text, View, createPortal, useWindow } = require('bark')
const styles = require('./picker.style')

module.exports = function Picker({ items, value, onChange }) {
  const [open, setOpen] = useState(false)
  const [top, setTop] = useState(0)
  const window = useWindow()

  return (
    <View style={styles.picker} onLayout={(frame) => setTop(frame.y + frame.height + 4)}>
      <Pressable style={styles.trigger} onPress={() => setOpen(!open)}>
        <Text style={styles.label}>{value.name}</Text>
        <Text style={styles.caret}>{open ? '^' : 'v'}</Text>
      </Pressable>

      {open
        ? createPortal(
            <View style={styles.overlay} onPointerUp={() => setOpen(false)}>
              <ScrollView
                style={[styles.menu, { top }]}
                contentStyle={styles.menuContent}
                onPointerUp={() => {}}
              >
                {items.map((item) => (
                  <Pressable
                    key={item.name}
                    style={[styles.item, item === value && styles.itemSelected]}
                    onPress={() => select(item)}
                  >
                    <Text style={[styles.itemLabel, item === value && styles.itemLabelSelected]}>
                      {item.name}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>,
            window
          )
        : null}
    </View>
  )

  function select(item) {
    onChange(item)
    setOpen(false)
  }
}
