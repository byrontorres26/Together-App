import { ReactNode } from 'react'
import { View, Text, Pressable, StyleSheet } from 'react-native'
import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons';import { ThemeColors, useTheme } from '../contexts/ThemeContext'

type Props = {
  label: string
  value?: string
  right?: ReactNode
  onPress?: () => void
  destructive?: boolean
  last?: boolean
}

export default function SettingsRow({ label, value, right, onPress, destructive, last }: Props) {
  const { colors } = useTheme()
  const styles = getStyles(colors)

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={[styles.row, !last && styles.divider]}
    >
      <Text style={[styles.label, destructive && { color: colors.primaryred }]}>{label}</Text>

      <View style={styles.right}>
        {right ?? (value ? <Text style={styles.value}>{value}</Text> : null)}
        {onPress && !right && !destructive ? (
          <MaterialDesignIcons name="chevron-right" size={20} color={colors.primarydark} style={{ opacity: 0.5 }} />
        ) : null}
      </View>
    </Pressable>
  )
}

const getStyles = (c: ThemeColors) =>
  StyleSheet.create({
    row: {
      minHeight: 52,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
      paddingHorizontal: 16,
    },
    divider: { borderBottomWidth: 1.5, borderBottomColor: c.offsetwhite },
    label: { fontFamily: 'Figtree_500Medium', fontSize: 16, color: c.primarydark },
    right: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 },
    value: { fontFamily: 'DMMono_400Regular', fontSize: 14, color: c.primarydark, opacity: 0.7 },
  })