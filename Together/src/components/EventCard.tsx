// src/components/EventCard.tsx
import { View, Text, StyleSheet } from 'react-native'
import { ThemeColors, useTheme } from '../contexts/ThemeContext'
import { i18n } from '../utils/i18n'
import { useLanguage } from '../contexts/LanguageContext'

export const EVENT_BLUE = '#2D55A0'

export type CoupleEvent = {
  id: string
  title: string
  startsAt: string            // ISO en UTC
  kind: 'call' | 'visit'
}

type Props = { event: CoupleEvent; myZone: string; partnerZone: string }

const fmt = (iso: string, timeZone: string, locale: string) =>
  new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit', hour12: true, timeZone })
    .format(new Date(iso)).toUpperCase()

export default function EventCard({ event, myZone, partnerZone }: Props) {
  const { colors } = useTheme()
  const { language } = useLanguage()
  const t = (key: string, options?: object) => i18n.t(key, options)
  const styles = getStyles(colors)
  const d = new Date(event.startsAt)
  const day = new Intl.DateTimeFormat(language, { day: '2-digit', timeZone: myZone }).format(d)
  const month = new Intl.DateTimeFormat(language, { month: 'short', timeZone: myZone })
    .format(d).replace('.', '').toUpperCase()
  const badgeColor = event.kind === 'visit' ? colors.primaryred : EVENT_BLUE

  return (
    <View style={styles.card}>
      <View style={[styles.badge, { backgroundColor: badgeColor }]}>
        <Text style={styles.badgeText}>{day}</Text>
        <Text style={styles.badgeText}>{month}</Text>
      </View>
      <View style={styles.info}>
        <Text style={styles.title}>{event.title}</Text>
        <Text style={styles.sub}>
          {t('event.partnerTime', { mine: fmt(event.startsAt, myZone, language), partner: fmt(event.startsAt, partnerZone, language) })}
        </Text>
      </View>
    </View>
  )
}

const getStyles = (c: ThemeColors) =>
  StyleSheet.create({
    card: {
      flexDirection: 'row', alignItems: 'center', gap: 14,
      backgroundColor: c.card, borderWidth: 1.5, borderColor: c.primarydark,
      borderRadius: 12, paddingVertical: 12, paddingHorizontal: 14,
    },
    badge: { borderRadius: 4, paddingVertical: 8, paddingHorizontal: 9, alignItems: 'center' },
    badgeText: { fontFamily: 'DMMono_500Medium', fontSize: 13, letterSpacing: 1, color: '#FFFFFF', lineHeight: 16 },
    info: { flex: 1, gap: 2 },
    title: { fontFamily: 'Figtree_700Bold', fontSize: 16, color: c.primarydark },
    sub: { fontFamily: 'Figtree_400Regular', fontSize: 14, color: c.primarydark, opacity: 0.7 },
  })