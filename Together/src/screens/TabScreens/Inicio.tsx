import { useCallback, useEffect, useState } from 'react'
import { ScrollView, View, Text, StyleSheet, Alert, RefreshControl } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useNavigation } from '@react-navigation/native'
import { ThemeColors, useTheme } from '../../contexts/ThemeContext'
import { i18n } from '../../utils/i18n'
import { useLanguage } from '../../contexts/LanguageContext'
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

const todayLabel = (locale: string) =>
  new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'short' })
    .format(new Date())
    .replace(/\./g, '')
    .replace(',', ' ·')
    .toUpperCase()

const momentTime = (moment: Moment, locale: string) =>
  new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit', hour12: true })
    .format(moment.takenAt)
    .toUpperCase()

export const Inicio = () => {
  const { colors } = useTheme()
  const { language } = useLanguage()
  const t = (key: string, options?: object) => i18n.t(key, options)
  const styles = getStyles(colors)
  const navigation = useNavigation<any>()
  const { anniversary, pairedAt, nextMeet, myZone, partnerZone, partnerId } = usePairing()

  const me = useClock(myZone)
  const partner = useClock(partnerZone)
  const diffH = Math.round((partner.offsetMin - me.offsetMin) / 60)
  const partnerCaption =
    diffH === 0
      ? t('home.sameTime')
      : t(diffH > 0 ? 'home.hoursLater' : 'home.hoursEarlier', { hours: Math.abs(diffH) })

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
      sin_pareja: t('home.noPartner'),
      desactivadas: t('home.disabled'),
      sin_tokens: t('home.noTokens'),
      espera: t('home.wait'),
      expo: t('home.expoError'),
    }

    Alert.alert(
      t('home.cannotSend'),
      messages[result.reason ?? ''] ?? t('common.retry'),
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
          <Text style={styles.date}>{todayLabel(language)}</Text>
          <Text style={styles.title}>
            {together !== null ? t('home.daysTogether', { days: together }) : t('home.appName')}
          </Text>
        </View>

        <View style={styles.row}>
          <ClockCard label={t('home.you')} timeZone={myZone} />
          <ClockCard label={t('home.partner')} timeZone={partnerZone} caption={partnerCaption} />
        </View>

        {nextMeet && <CountdownCard targetDate={parseDateKey(nextMeet)} />}

        <MomentCard
          title={t('home.momentTitle')}
          photoUri={partnerMoment?.url}
          description={
            partnerMoment
              ? t('home.momentSentAt', { time: momentTime(partnerMoment, language) })
              : t('home.momentEmpty')
          }
          onPress={() => navigation.navigate('Momentos')}
        />

        <CustomButton
          title={t('home.thinkOfYou')}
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
