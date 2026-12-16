import { useCallback, useState } from 'react'
import { ScrollView, View, Text, Alert, StyleSheet, RefreshControl } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import * as ImagePicker from 'expo-image-picker'
import * as ImageManipulator from 'expo-image-manipulator'
import * as MediaLibrary from 'expo-media-library'
import { File, Paths } from 'expo-file-system'
import { ThemeColors, useTheme } from '../../contexts/ThemeContext'
import { i18n } from '../../utils/i18n'
import { useLanguage } from '../../contexts/LanguageContext'
import CustomButton from '../../components/CustomButton'
import MomentCard from '../../components/MomentCard'
import { usePairing } from '../../contexts/PairingContext'
import {
  cleanupExpiredMoments,
  getMyMoment,
  getPartnerMoment,
  uploadMoment,
} from '../../lib/moments'
import type { Moment } from '../../lib/moments'
import { useMomentsSync } from '../../utils/hooks/useMomentsSync'

const timeOf = (moment: Moment, locale: string) =>
  new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit', hour12: true })
    .format(moment.takenAt)
    .toUpperCase()

export const Momentos = () => {
  const { colors } = useTheme()
  const { language } = useLanguage() // suscribe la pantalla al cambio de idioma
  const t = (key: string, options?: object) => i18n.t(key, options)
  const styles = getStyles(colors)
  const { partnerId } = usePairing()
  const [mine, setMine] = useState<Moment | null>(null)
  const [partner, setPartner] = useState<Moment | null>(null)
  const [busy, setBusy] = useState(false)
  const [refreshing, setRefreshing] = useState(false)

  const load = useCallback(async () => {
    try {
      await cleanupExpiredMoments()
      const [myMoment, partnerMoment] = await Promise.all([
        getMyMoment(),
        partnerId ? getPartnerMoment(partnerId) : Promise.resolve(null),
      ])
      setMine(myMoment)
      setPartner(partnerMoment)
    } catch (e) {
      console.log('Momentos:', e)
    }
  }, [partnerId])

  useMomentsSync('moments-momentos', load)

  const onRefresh = async () => {
    setRefreshing(true)
    await load()
    setRefreshing(false)
  }

  const takeMoment = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync()
    if (!perm.granted) {
      Alert.alert(t('moments.noPermission'), t('moments.cameraPermission'))
      return
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 1,
    })
    if (result.canceled) return

    setBusy(true)
    try {
      // Comprime antes de subir: ahorra almacenamiento y datos
      const small = await ImageManipulator.manipulateAsync(
        result.assets[0].uri,
        [{ resize: { width: 1080 } }],
        { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG },
      )

      const saved = await uploadMoment(small.uri)
      setMine(saved)
      Alert.alert(t('moments.sentTitle'), t('moments.sentMessage'))
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e)
      console.log('Momentos:', message)
      Alert.alert(t('moments.sendErrorTitle'), t('moments.sendErrorMessage'))
    } finally {
      setBusy(false)
    }
  }

  const saveToPhone = async (moment: Moment) => {
    const perm = await MediaLibrary.requestPermissionsAsync(true) // true = solo escritura
    if (!perm.granted) {
      Alert.alert(t('moments.noPermission'), t('moments.galleryPermission'))
      return
    }

    try {
      const file = await File.downloadFileAsync(
        moment.url,
        new File(Paths.cache, `momento-${Date.now()}.jpg`),
      )
      await MediaLibrary.Asset.create(file.uri)
      Alert.alert(t('moments.savedTitle'), t('moments.savedMessage'))
    } catch {
      Alert.alert(t('moments.saveErrorTitle'), t('moments.saveErrorMessage'))
    }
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
          <Text style={styles.eyebrow}>{t('moments.eyebrow')}</Text>
          <Text style={styles.title}>{t('moments.title')}</Text>
        </View>

        <MomentCard
          variant="polaroid"
          photoUri={mine?.url}
          timeLabel={mine ? t('moments.todayAt', { time: timeOf(mine, language) }) : t('moments.noMoment')}
          expiresAt={mine?.expiresAt}
        />

        <Text style={styles.note}>
          {mine ? t('moments.noteSent') : t('moments.noteEmpty')}
        </Text>

        <View style={styles.actions}>
          <View style={styles.full}>
            <CustomButton
              title={mine ? t('moments.new') : t('moments.take')}
              variant="primary"
              disable={busy}
              onPressButton={takeMoment}
            />
          </View>
        </View>

        {partner && (
          <View style={styles.partner}>
            <Text style={styles.eyebrow}>{t('moments.partnerSees')}</Text>
            <MomentCard
              variant="polaroid"
              photoUri={partner.url}
              timeLabel={t('moments.fromPartner', { time: timeOf(partner, language) })}
              expiresAt={partner.expiresAt}
            />
            <CustomButton
              title={t('moments.saveToPhone')}
              variant="secondary"
              onPressButton={() => saveToPhone(partner)}
            />
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}

const getStyles = (c: ThemeColors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
    content: { flexGrow: 1, paddingHorizontal: 24, paddingTop: 22, paddingBottom: 100, gap: 22 },
    header: { gap: 6 },
    eyebrow: {
      fontFamily: 'DMMono_400Regular', fontSize: 12, letterSpacing: 2,
      color: c.primarydark, opacity: 0.7,
    },
    title: { fontFamily: 'YoungSerif_400Regular', fontSize: 32, lineHeight: 35, color: c.primarydark },
    note: {
      fontFamily: 'Figtree_400Regular', fontSize: 15, lineHeight: 22,
      color: c.primarydark, opacity: 0.75,
    },
    actions: { flexDirection: 'row', gap: 12, marginTop: 'auto' },
    full: { flex: 1 },
    partner: { gap: 14 },
  })
