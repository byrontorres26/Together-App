import { useEffect, useState } from 'react'
import { ScrollView, View, Text, Switch, Alert, StyleSheet } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { ThemeColors, useTheme } from '../../contexts/ThemeContext'
import { i18n } from '../../utils/i18n'
import { useLanguage } from '../../contexts/LanguageContext'
import SettingsRow from '../../components/SettingsRow'
import DatePickerModal from '../../components/DatePickerModal'
import ZonePickerModal, { zoneLabel } from '../../components/ZonePickerModal'
import { useAuth } from '../../contexts/AuthContext'
import { usePairing } from '../../contexts/PairingContext'
import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { RootStackParamList } from '../../navigation/StackNavigation'
import { getThinkingPref, setThinkingPref, unregisterPush } from '../../lib/notifications'
import { formatDateKey } from '../../utils/types/dates'

type DateField = 'anniversary' | 'nextMeet'

export const Settings = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>()
  const { colors, isDark, toggleTheme } = useTheme()
  const { language, setLanguage } = useLanguage()
  const t = (key: string, options?: object) => i18n.t(key, options)
  const styles = getStyles(colors)
  const [thinkingPush, setThinkingPush] = useState(true)
  const [dateField, setDateField] = useState<DateField | null>(null)
  const [zoneOpen, setZoneOpen] = useState(false)
  const { logout } = useAuth()
  const {
    partnerId,
    unlinking,
    unlinkPartner,
    anniversary,
    nextMeet,
    myZone,
    partnerZone,
    setAnniversary,
    setNextMeet,
    setMyZone,
  } = usePairing()

  // Carga la preferencia guardada al abrir la pantalla
  useEffect(() => {
    getThinkingPref().then(setThinkingPush)
  }, [])

  const onToggleThinking = (value: boolean) => {
    setThinkingPush(value)   // cambia al instante
    setThinkingPref(value)   // y se guarda en Supabase
  }

  const saveDate = async (dateKey: string) => {
    const field = dateField
    setDateField(null)

    try {
      if (field === 'anniversary') await setAnniversary(dateKey)
      if (field === 'nextMeet') await setNextMeet(dateKey)
    } catch {
      Alert.alert(t('settings.saveErrorTitle'), t('settings.saveErrorMessage'))
    }
  }

  const chooseZone = async (zone: string) => {
    setZoneOpen(false)

    try {
      await setMyZone(zone)
    } catch {
      Alert.alert(t('settings.saveErrorTitle'), t('settings.saveErrorMessage'))
    }
  }

  const signOut = async () => {
    try {
      await unregisterPush()
      await logout()
      navigation.replace('Login')
    } catch (error) {
      console.log('Error al cerrar sesión:', error)
    }
  }

  const unlink = () =>
    Alert.alert(
      t('settings.unlinkTitle'),
      t('settings.unlinkMessage'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('settings.unlink'),
          style: 'destructive',
          onPress: async () => {
            try {
              await unlinkPartner()
            } catch {
              Alert.alert(t('settings.unlinkErrorTitle'), t('settings.saveErrorMessage'))
            }
          },
        },
      ],
    )

  const switchColors = { false: colors.offsetwhite, true: colors.primaryred }
  const dateTitle = dateField === 'nextMeet' ? t('settings.nextMeet') : t('settings.anniversary')

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>{t('settings.title')}</Text>

        <Text style={styles.section}>{t('settings.sectionCouple')}</Text>
        <View style={styles.group}>
          <SettingsRow
            label={t('settings.anniversary')}
            value={anniversary ? formatDateKey(anniversary) : t('common.add')}
            onPress={() => setDateField('anniversary')}
          />
          <SettingsRow
            label={t('settings.nextMeet')}
            value={nextMeet ? formatDateKey(nextMeet) : t('common.add')}
            onPress={() => setDateField('nextMeet')}
          />
          <SettingsRow
            label={t('settings.myZone')}
            value={zoneLabel(myZone)}
            onPress={() => setZoneOpen(true)}
          />
          <SettingsRow label={t('settings.partnerZone')} value={zoneLabel(partnerZone)} last />
        </View>

        <Text style={styles.section}>{t('settings.sectionTheme')}</Text>
        <View style={styles.group}>
          <SettingsRow
            label={t('settings.darkMode')}
            right={<Switch value={!!isDark} onValueChange={toggleTheme} trackColor={switchColors} />}
            last
          />
        </View>

        <Text style={styles.section}>{t('settings.language')}</Text>
        <View style={styles.group}>
          <SettingsRow
            label={t('settings.languageEs')}
            value={language === 'es' ? '✓' : undefined}
            onPress={() => setLanguage('es')}
          />
          <SettingsRow
            label={t('settings.languageEn')}
            value={language === 'en' ? '✓' : undefined}
            onPress={() => setLanguage('en')}
            last
          />
        </View>

        <Text style={styles.section}>{t('settings.sectionNotifications')}</Text>
        <View style={styles.group}>
          <SettingsRow
            label={t('settings.thinkingPush')}
            right={<Switch value={thinkingPush} onValueChange={onToggleThinking} trackColor={switchColors} />}
            last
          />
        </View>

        <Text style={styles.section}>{t('settings.sectionAccount')}</Text>
        <View style={styles.group}>
          <SettingsRow label={t('settings.logout')} onPress={signOut} />
          <SettingsRow
            label={unlinking ? t('settings.unlinking') : t('settings.unlink')}
            onPress={partnerId && !unlinking ? unlink : undefined}
            destructive
            last
          />
        </View>
      </ScrollView>

      {dateField !== null && (
        <DatePickerModal
          key={dateField}
          visible
          title={dateTitle}
          value={dateField === 'nextMeet' ? nextMeet : anniversary}
          onClose={() => setDateField(null)}
          onSave={saveDate}
        />
      )}

      <ZonePickerModal
        visible={zoneOpen}
        value={myZone}
        onClose={() => setZoneOpen(false)}
        onSelect={chooseZone}
      />
    </SafeAreaView>
  )
}

const getStyles = (c: ThemeColors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
    content: { paddingHorizontal: 24, paddingTop: 22, paddingBottom: 100, gap: 10 },
    title: {
      fontFamily: 'YoungSerif_400Regular',
      fontSize: 32,
      color: c.primarydark,
      marginBottom: 8,
    },
    section: {
      fontFamily: 'DMMono_400Regular',
      fontSize: 12,
      letterSpacing: 2,
      color: c.primarydark,
      opacity: 0.7,
      marginTop: 14,
    },
    group: {
      backgroundColor: c.card,
      borderWidth: 1.5,
      borderColor: c.primarydark,
      borderRadius: 12,
      overflow: 'hidden',
    },
  })
