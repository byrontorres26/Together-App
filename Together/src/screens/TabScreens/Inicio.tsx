import { useCallback, useEffect, useState } from 'react'
import { ScrollView, View, Text, StyleSheet, Alert, RefreshControl } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useNavigation } from '@react-navigation/native'
import { ThemeColors, useTheme } from '../../contexts/ThemeContext'
import CustomButton from '../../components/CustomButton'
import ClockCard from '../../components/ClockCard'
import MomentCard from '../../components/MomentCard'
import CountdownCard from '../../components/CountdownCard'
import { useClock } from '../../utils/hooks/useClock'
import { daysBetween, parseDateKey, toDateKey } from '../../utils/types/dates'
import { useMomentsSync } from '../../utils/hooks/useMomentsSync'
import { registerForPushNotifications, sendThinkingOfYou } from '../../lib/notifications'
import { cleanupExpiredMoments, getPartnerMoment } from '../../lib/moments'
import type { Moment } from '../../lib/moments'
import { usePairing } from '../../contexts/PairingContext'

const todayLabel = () =>
  new Intl.DateTimeFormat('es', { weekday: 'long', day: 'numeric', month: 'short' })
    .format(new Date())
    .replace(/\./g, '')
    .replace(',', ' ·')
    .toUpperCase()

const momentTime = (moment: Moment) =>
  new Intl.DateTimeFormat('es', { hour: 'numeric', minute: '2-digit', hour12: true })
    .format(moment.takenAt)
    .toUpperCase()

export const Inicio = () => {
  const { colors } = useTheme()
  const styles = getStyles(colors)
  const navigation = useNavigation<any>()
  const { anniversary, pairedAt, nextMeet, myZone, partnerZone, partnerId } = usePairing()

  const me = useClock(myZone)
  const partner = useClock(partnerZone)
  const diffH = Math.round((partner.offsetMin - me.offsetMin) / 60)
  const partnerCaption =
    diffH === 0 ? 'Misma hora'
    : `${Math.abs(diffH)} h ${diffH > 0 ? 'más tarde' : 'más temprano'}`

  const startKey = anniversary ?? (pairedAt ? toDateKey(new Date(pairedAt)) : null)
  const together = startKey ? daysBetween(parseDateKey(startKey), new Date()) : null

  const [partnerMoment, setPartnerMoment] = useState<Moment | null>(null)
  const [refreshing, setRefreshing] = useState(false)

  //PUSH NOTIFICATIONS
  useEffect(() => {
    registerForPushNotifications().then(token => console.log('PUSH TOKEN:', token))
    cleanupExpiredMoments().catch(() => {})
  }, [])

  // Refresca el momento de la pareja al volver a esta pantalla
  const loadPartnerMoment = useCallback(async () => {
    if (!partnerId) {
      setPartnerMoment(null)
      return
    }

    try {
      setPartnerMoment(await getPartnerMoment(partnerId))
    } catch {
      // sin conexión: deja la foto anterior
    }
  }, [partnerId])

  useMomentsSync('moments-inicio', loadPartnerMoment)

  const onRefresh = async () => {
    setRefreshing(true)
    await cleanupExpiredMoments().catch(() => {})
    await loadPartnerMoment()
    setRefreshing(false)
  }

  const thinkOfYou = async () => {
    const result = await sendThinkingOfYou()
    if (result.ok) return

    const messages: Record<string, string> = {
      sin_pareja: 'Todavía no tienes una pareja vinculada.',
      desactivadas: 'Tu pareja desactivó las notificaciones de “Pienso en ti”.',
      sin_tokens: 'Tu pareja aún no abre la app en un teléfono con notificaciones activadas.',
      espera: 'Espera un minuto antes de volver a enviarlo.',
      expo: 'Expo no pudo entregar la notificación. Revisa las credenciales push del proyecto.',
    }

    Alert.alert(
      'No se pudo enviar',
      messages[result.reason ?? ''] ?? 'Intenta de nuevo en un momento.',
    )
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primarydark}
            colors={[colors.primaryred]}
          />
        }
      >
        <View style={styles.header}>
          <Text style={styles.date}>{todayLabel()}</Text>
          <Text style={styles.title}>
            {together !== null ? `${together} días juntos` : 'Together'}
          </Text>
        </View>

        <View style={styles.row}>
          <ClockCard label="TÚ" timeZone={myZone} />
          <ClockCard label="TU PAREJA" timeZone={partnerZone} caption={partnerCaption} />
        </View>

        {nextMeet && <CountdownCard targetDate={parseDateKey(nextMeet)} />}

        <MomentCard
          title="Momento de hoy"
          photoUri={partnerMoment?.url}
          description={
            partnerMoment
              ? `Te lo mandó a las ${momentTime(partnerMoment)}`
              : 'Tu pareja aún no manda el suyo. Envía el tuyo primero.'
          }
          onPress={() => navigation.navigate('Momentos')}
        />

        <CustomButton
          title="Pienso en ti"
          variant="tertiary"   // tu variant rojo
          onPressButton={thinkOfYou}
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
