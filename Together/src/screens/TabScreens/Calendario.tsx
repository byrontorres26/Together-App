import { useMemo, useState } from 'react'
import { ScrollView, View, Text, Pressable, StyleSheet } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Calendar, DateData } from 'react-native-calendars'
import { ThemeColors, useTheme } from '../../contexts/ThemeContext'
import CustomButton from '../../components/CustomButton'
import EventCard, { CoupleEvent, EVENT_BLUE } from '../../components/EventCard'
import '../../utils/types/calendarLocal'
import AddEventModal from '../../components/AddEventModal'
import { usePairing } from '../../contexts/PairingContext'

// Datos de ejemplo: luego vienen de Supabase (tabla events)
const EVENTS: CoupleEvent[] = [
  { id: '1', title: 'Videollamada', startsAt: '2026-12-07T02:00:00Z', kind: 'call' },
  { id: '2', title: 'Videollamada', startsAt: '2026-12-14T02:00:00Z', kind: 'call' },
  { id: '3', title: 'Nos vemos', startsAt: '2026-12-20T15:00:00Z', kind: 'visit' },
]

const dayKey = (iso: string, zone: string) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: zone }).format(new Date(iso)) // YYYY-MM-DD

export default function Calendario() {
  const { colors } = useTheme()
  const styles = getStyles(colors)
  const { myZone, partnerZone } = usePairing()
  const [selected, setSelected] = useState<string | null>(null)

  const byDay = useMemo(() => {
    const map: Record<string, CoupleEvent[]> = {}
    EVENTS.forEach(e => { (map[dayKey(e.startsAt, myZone)] ||= []).push(e) })
    return map
  }, [myZone])

  const list = selected
    ? byDay[selected] ?? []
    : EVENTS.filter(e => new Date(e.startsAt) >= new Date())
      .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
      const [modalOpen, setModalOpen] = useState(false)

const addEvent = () => {
  // TODO: insertar en Supabase; Realtime lo refleja en el teléfono de tu pareja
  setModalOpen(false)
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
            const events = byDay[date.dateString] ?? []
            const meet = events.some(e => e.kind === 'visit')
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
                {!meet && events.length > 0 && <View style={styles.dot} />}
              </Pressable>
            )
          }}
        />

        <Text style={styles.sectionLabel}>{selected ? 'ESE DÍA' : 'PRÓXIMOS'}</Text>
        <View style={styles.list}>
          {list.length === 0 ? (
            <Text style={styles.empty}>No hay planes.</Text>
          ) : (
            list.map(e => (
              <EventCard key={e.id} event={e} myZone={myZone} partnerZone={partnerZone} />
            ))
          )}
        </View>

        <CustomButton title="Agregar plan" variant="primary" onPressButton={() => setModalOpen(true)} />

        <AddEventModal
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