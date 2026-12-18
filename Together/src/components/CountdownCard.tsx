// src/components/CountdownCard.tsx
import { View, Text, StyleSheet } from 'react-native'
import { ThemeColors, useTheme } from '../contexts/ThemeContext'
import { i18n } from '../utils/i18n'
import { useLanguage } from '../contexts/LanguageContext'
import { AirmailStripe } from './Airmail'
import { daysBetween, stampDate } from '../utils/types/dates'

type Props = {
  label?: string      // "PARA VERSE"
  targetDate: Date
}

export default function CountdownCard({ label, targetDate }: Props) {
  const { colors } = useTheme()
  const { language } = useLanguage()
  const t = (key: string, options?: object) => i18n.t(key, options)
  const styles = getStyles(colors)
  const days = Math.max(0, daysBetween(new Date(), targetDate))
  const resolvedLabel = label ?? t('countdown.label')

  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <View>
          <Text style={styles.label}>{resolvedLabel}</Text>
          <Text style={styles.number}>{days}</Text>
          <Text style={styles.unit}>{days === 1 ? t('countdown.day') : t('countdown.days')}</Text>
        </View>
        <Text style={styles.stamp}>{stampDate(targetDate)}</Text>
      </View>
      <AirmailStripe/>
    </View>
  )
}

const getStyles = (c: ThemeColors) =>
  StyleSheet.create({
    card: { backgroundColor: c.primarydark, borderRadius: 12, overflow: 'hidden' },
    row: {
      flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end',
      paddingHorizontal: 20, paddingTop: 20, paddingBottom: 18,
    },
    label: {
      fontFamily: 'DMMono_400Regular', fontSize: 12, letterSpacing: 2,
      color: c.card, opacity: 0.8,
    },
    number: {
      fontFamily: 'YoungSerif_400Regular', fontSize: 72, lineHeight: 76, color: c.card,
    },
    unit: { fontFamily: 'Figtree_500Medium', fontSize: 16, color: c.card },
    stamp: {
      fontFamily: 'DMMono_400Regular', fontSize: 13, letterSpacing: 1,
      color: c.card, borderWidth: 1.5, borderColor: c.card, borderRadius: 4,
      paddingVertical: 6, paddingHorizontal: 10,
      transform: [{ rotate: '-3deg' }],
    },
  })