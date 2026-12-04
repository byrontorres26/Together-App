import { ScrollView, View, Text, StyleSheet } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useNavigation } from '@react-navigation/native'
import { ThemeColors, useTheme } from '../../contexts/ThemeContext'
import CustomButton from '../../components/CustomButton'
import ClockCard from '../../components/ClockCard'
import MomentCard from '../../components/MomentCard'
import CountdownCard from '../../components/CountdownCard'
import { useClock } from '../../utils/hooks/useClock'
import { daysBetween } from '../../utils/types/dates'

// Datos de ejemplo: luego vienen de Supabase
const couple = {
  startDate: new Date(2026, 3, 12),
  meetDate: new Date(2026, 11, 20),
  myZone: 'America/Tegucigalpa',
  partnerZone: 'America/Mexico_City',
}

const todayLabel = () =>
  new Intl.DateTimeFormat('es', { weekday: 'long', day: 'numeric', month: 'short' })
    .format(new Date())
    .replace(/\./g, '')
    .replace(',', ' ·')
    .toUpperCase()

export const Inicio = () => {
  const { colors } = useTheme()
  const styles = getStyles(colors)
  const navigation = useNavigation<any>()

  const me = useClock(couple.myZone)
  const partner = useClock(couple.partnerZone)
  const diffH = Math.round((partner.offsetMin - me.offsetMin) / 60)
  const partnerCaption =
    diffH === 0 ? 'Misma hora'
    : `${Math.abs(diffH)} h ${diffH > 0 ? 'más tarde' : 'más temprano'}`

  const together = daysBetween(couple.startDate, new Date())

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.date}>{todayLabel()}</Text>
          <Text style={styles.title}>{together} días juntos</Text>
        </View>

        <View style={styles.row}>
          <ClockCard label="TÚ" timeZone={couple.myZone} />
          <ClockCard label="TU PAREJA" timeZone={couple.partnerZone} caption={partnerCaption} />
        </View>

        <CountdownCard targetDate={couple.meetDate} />

        <MomentCard
          title="Momento de hoy"
          description="Tu pareja aún no manda el suyo. Envía el tuyo primero."
          onPress={() => navigation.navigate('Momento')}
        />

        <CustomButton
          title="Pienso en ti"
          variant="tertiary"   // tu variant rojo
          onPressButton={() => {
            // TODO: enviar push a tu pareja
          }}
        />
      </ScrollView>
    </SafeAreaView>
  )
}

const getStyles = (c: ThemeColors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
    content: { paddingHorizontal: 24, paddingTop: 22, paddingBottom: 24, gap: 16 },
    header: { gap: 6 },
    date: {
      fontFamily: 'DMMono_400Regular', fontSize: 12, letterSpacing: 2,
      color: c.primarydark, opacity: 0.7,
    },
    title: { fontFamily: 'YoungSerif_400Regular', fontSize: 32, color: c.primarydark },
    row: { flexDirection: 'row', gap: 12 },
  })