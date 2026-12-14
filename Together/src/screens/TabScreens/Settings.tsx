import { useEffect, useState } from 'react'
import { ScrollView, View, Text, Switch, Alert, StyleSheet } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { ThemeColors, useTheme } from '../../contexts/ThemeContext'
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
      Alert.alert('No se pudo guardar', 'Intenta de nuevo.')
    }
  }

  const chooseZone = async (zone: string) => {
    setZoneOpen(false)

    try {
      await setMyZone(zone)
    } catch {
      Alert.alert('No se pudo guardar', 'Intenta de nuevo.')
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
      'Desvincular pareja',
      'Se cierra el espacio compartido y ninguno de los dos verá los momentos ni los planes. No se puede deshacer.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Desvincular',
          style: 'destructive',
          onPress: async () => {
            try {
              await unlinkPartner()
            } catch {
              Alert.alert('No se pudo desvincular', 'Intenta de nuevo.')
            }
          },
        },
      ],
    )

  const switchColors = { false: colors.offsetwhite, true: colors.primaryred }
  const dateTitle = dateField === 'nextMeet' ? 'Próximo encuentro' : 'Aniversario'

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Ajustes</Text>

        <Text style={styles.section}>PAREJA</Text>
        <View style={styles.group}>
          <SettingsRow
            label="Aniversario"
            value={anniversary ? formatDateKey(anniversary) : 'Agregar'}
            onPress={() => setDateField('anniversary')}
          />
          <SettingsRow
            label="Próximo encuentro"
            value={nextMeet ? formatDateKey(nextMeet) : 'Agregar'}
            onPress={() => setDateField('nextMeet')}
          />
          <SettingsRow
            label="Mi zona horaria"
            value={zoneLabel(myZone)}
            onPress={() => setZoneOpen(true)}
          />
          <SettingsRow label="Zona de tu pareja" value={zoneLabel(partnerZone)} last />
        </View>

        <Text style={styles.section}>TEMA</Text>
        <View style={styles.group}>
          <SettingsRow
            label="Modo oscuro"
            right={<Switch value={!!isDark} onValueChange={toggleTheme} trackColor={switchColors} />}
            last
          />
        </View>

        <Text style={styles.section}>NOTIFICACIONES</Text>
        <View style={styles.group}>
          <SettingsRow
            label="“Pienso en ti”"
            right={<Switch value={thinkingPush} onValueChange={onToggleThinking} trackColor={switchColors} />}
            last
          />
        </View>

        <Text style={styles.section}>CUENTA</Text>
        <View style={styles.group}>
          <SettingsRow label="Cerrar sesión" onPress={signOut} />
          <SettingsRow
            label={unlinking ? 'Desvinculando...' : 'Desvincular pareja'}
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
