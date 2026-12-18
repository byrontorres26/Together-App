import { useCallback, useMemo, useState } from 'react'
import { ScrollView, View, Text, Pressable, Alert, StyleSheet } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useFocusEffect } from '@react-navigation/native'
import { Calendar, DateData } from 'react-native-calendars'
import { ThemeColors, useTheme } from '../../contexts/ThemeContext'
import { i18n } from '../../utils/i18n'
import { useLanguage } from '../../contexts/LanguageContext'
import CustomButton from '../../components/CustomButton'
import EventCard, { CoupleEvent, EVENT_BLUE } from '../../components/EventCard'
import '../../utils/types/calendarLocal'
import AddEventModal from '../../components/AddEventModal'
import { usePairing } from '../../contexts/PairingContext'
import { createEvent, getEvents, subscribeToEvents } from '../../lib/events'
import type { EventRow } from '../../lib/events'

const toCoupleEvent = (row: EventRow): CoupleEvent => ({
  id: row.id,
  title: row.title,
  startsAt: row.starts_at,
  kind: row.kind,
})

const dayKey = (iso: string, zone: string) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: zone }).format(new Date(iso)) // YYYY-MM-DD

export default function Calendario() {
  const { colors } = useTheme()
  const { language } = useLanguage() // suscribe la pantalla al cambio de idioma
  const t = (key: string, options?: object) => i18n.t(key, options)
  const styles = getStyles(colors)
  const { myZone, partnerZone } = usePairing()
  const [selected, setSelected] = useState<string | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [events, setEvents] = useState<CoupleEvent[]>([])

  const load = useCallback(async () => {
    try {
      const rows = await getEvents()
      setEvents(rows.map(toCoupleEvent))
    } catch (e) {
      console.log('Calendario:', e)
    }
  }, [])

  // Carga al entrar y escucha los planes nuevos de la pareja.
  useFocusEffect(
    useCallback(() => {
      load()
      const unsubscribe = subscribeToEvents('events-calendar', load)
      return unsubscribe
    }, [load]),
  )

  const byDay = useMemo(() => {
    const map: Record<string, CoupleEvent[]> = {}
    events.forEach(e => { (map[dayKey(e.startsAt, myZone)] ||= []).push(e) })
    return map
  }, [events, myZone])

  const upcoming = useMemo(
    () => events
      .filter(e => new Date(e.startsAt) >= new Date())
      .sort((a, b) => a.startsAt.localeCompare(b.startsAt)),
    [events],
  )

  const list = selected ? byDay[selected] ?? [] : upcoming

  const addEvent = async (event: Omit<CoupleEvent, 'id'>) => {
    setModalOpen(false)
    setSelected(null)

    try {
      const row = await createEvent({
        title: event.title,
        kind: event.kind,
        startsAt: event.startsAt,
      })
      setEvents(prev => [...prev, toCoupleEvent(row)])
    } catch {
      Alert.alert(t('calendar.saveErrorTitle'), t('calendar.saveErrorMessage'))
    }
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Calendar
          key={colors.background}   // fuerza repintar al cambiar claro/oscuro
          firstDay={1}
          hideExtraDays
          enableSwipeMonths
          onDayPress={(d: DateData) =>
            setSelected(prev => (prev === d.dateString ? null : d.dateString))}
          theme={{
            calendarBackground: 'transparent',
            textMonthFontFamily: 'YoungSerif_400Regular',
            textMonthFontSize: 28,
            monthTextColor: colors.primarydark,
            arrowColor: colors.primarydark,
            textDayHeaderFontFamily: 'DMMono_400Regular',
            textDayHeaderFontSize: 12,
            textSectionTitleColor: colors.primarydark,
          }}
          dayComponent={({ date, state }) => {
            if (!date) return null
            const dayEvents = byDay[date.dateString] ?? []
            const meet = dayEvents.some(e => e.kind === 'visit')
            const isSel = selected === date.dateString
            const isToday = state === 'today'
            return (
              <Pressable
                onPress={() => setSelected(prev => (prev === date.dateString ? null : date.dateString))}
                style={[
                  styles.day,
                  meet && { backgroundColor: colors.primaryred },
                  isSel && !meet && { borderWidth: 1.5, borderColor: colors.primarydark },
                  isToday && !meet && !isSel && { borderWidth: 1.5, borderColor: colors.primarydark, opacity: 0.6 },
                ]}
              >
                <Text style={[styles.dayText, meet && { color: '#FFFFFF' }]}>{date.day}</Text>
                {!meet && dayEvents.length > 0 && <View style={styles.dot} />}
              </Pressable>
            )
          }}
        />

        <Text style={styles.sectionLabel}>{selected ? t('calendar.thatDay') : t('calendar.upcoming')}</Text>
        <View style={styles.list}>
          {list.length === 0 ? (
            <Text style={styles.empty}>
              {selected ? t('calendar.emptyDay') : t('calendar.emptyUpcoming')}
            </Text>
          ) : (
            list.map(e => (
              <EventCard key={e.id} event={e} myZone={myZone} partnerZone={partnerZone} />
            ))
          )}
        </View>

        <CustomButton title={t('calendar.addPlan')} variant="primary" onPressButton={() => setModalOpen(true)} />

        <AddEventModal
          key={selected ?? 'sin-dia'}
          visible={modalOpen}
          partnerZone={partnerZone}
          initialDate={selected ? new Date(selected + 'T12:00:00') : undefined}
          onClose={() => setModalOpen(false)}
          onSave={addEvent}
        />
      </ScrollView>
    </SafeAreaView>
  )
}

const getStyles = (c: ThemeColors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
    content: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 100, gap: 16 },
    day: {
      width: 44, height: 44, borderRadius: 22,
      alignItems: 'center', justifyContent: 'center', gap: 2,
    },
    dayText: { fontFamily: 'DMMono_500Medium', fontSize: 15, color: c.primarydark },
    dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: EVENT_BLUE },
    sectionLabel: {
      fontFamily: 'DMMono_400Regular', fontSize: 12, letterSpacing: 2,
      color: c.primarydark, opacity: 0.7, marginTop: 8, paddingHorizontal: 8,
    },
    list: { gap: 10, paddingHorizontal: 8 },
    empty: { fontFamily: 'Figtree_400Regular', fontSize: 15, color: c.primarydark, opacity: 0.7 },
  })
