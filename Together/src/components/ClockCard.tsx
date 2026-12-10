// src/components/ClockCard.tsx
import { View, Text, StyleSheet } from 'react-native'
import { ThemeColors, useTheme } from '../contexts/ThemeContext'
import { useClock } from '../utils/hooks/useClock'

type Props = {
  label: string        // "TÚ", "TU PAREJA"
  timeZone: string     // "America/Tegucigalpa"
  caption?: string     // "Noche", "2 h más tarde"
}

export default function ClockCard({ label, timeZone, caption }: Props) {
  const { colors } = useTheme()
  const styles = getStyles(colors)
  const { time } = useClock(timeZone)

  return (
    <View style={styles.card}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.time}>{time.toUpperCase()}</Text>
      {caption ? <Text style={styles.caption}>{caption}</Text> : null}
    </View>
  )
}

const getStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    card: {
      flex: 1,
      backgroundColor: colors.card,
      borderWidth: 1.5,
      borderColor: colors.primarydark,
      borderRadius: 12,
      paddingVertical: 14,
      paddingHorizontal: 16,
      gap: 4,
    },
    label: {
      fontFamily: 'DMMono_400Regular', fontSize: 12, letterSpacing: 2,
      color: colors.primarydark, opacity: 0.7,
    },
    time: { fontFamily: 'DMMono_500Medium', fontSize: 22, color: colors.primarydark },
    caption: {
      fontFamily: 'Figtree_400Regular', fontSize: 14,
      color: colors.primarydark, opacity: 0.7,
    },
  })