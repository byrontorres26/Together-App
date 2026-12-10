import { useState } from 'react'
import { ScrollView, View, Text, Switch, Alert, StyleSheet } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { ThemeColors, useTheme } from '../../contexts/ThemeContext'
import SettingsRow from '../../components/SettingsRow'
import { useAuth } from '../../contexts/AuthContext'
import { usePairing } from '../../contexts/PairingContext'
import { NativeStackScreenProps } from '@react-navigation/native-stack'
import { RootStackParamList } from '../../navigation/StackNavigation'

// Datos de ejemplo: luego vienen de Supabase
const couple = { anniversary: '12 abr 2026', myZone: 'America/Tegucigalpa' }
type Props = NativeStackScreenProps<RootStackParamList, 'MainTabs'>

export const Settings = ({ navigation }: Props) => {
  const { colors, isDark, toggleTheme } = useTheme()
  const styles = getStyles(colors)
  const [thinkingPush, setThinkingPush] = useState(true)
  const [planReminders, setPlanReminders] = useState(true)
  const { logout } = useAuth();
  const { partnerId, unlinking, unlinkPartner } = usePairing();

  const signOut = async () => {
    try {
      await logout();
      navigation.replace('Login');
    } catch (error) {
      console.log('Error al cerrar sesión:', error);
    }
  };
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
              await unlinkPartner();
            } catch (error) {
              Alert.alert('No se pudo desvincular', 'Intenta de nuevo.');
            }
          },
        },
      ],
    )

  const switchColors = { false: colors.offsetwhite, true: colors.primaryred }

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Ajustes</Text>

        <Text style={styles.section}>PAREJA</Text>
        <View style={styles.group}>
          <SettingsRow label="Aniversario" value={couple.anniversary} onPress={() => { }} />
          <SettingsRow
            label="Mi zona horaria"
            value={couple.myZone.split('/')[1].replace('_', ' ')}
            onPress={() => { }}
            last
          />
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
            right={<Switch value={thinkingPush} onValueChange={setThinkingPush} trackColor={switchColors} />}
          />
          <SettingsRow
            label="Recordatorios de planes"
            right={<Switch value={planReminders} onValueChange={setPlanReminders} trackColor={switchColors} />}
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