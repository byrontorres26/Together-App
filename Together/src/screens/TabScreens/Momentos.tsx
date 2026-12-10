import { useState } from 'react'
import { ScrollView, View, Text, Alert, StyleSheet } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import * as ImagePicker from 'expo-image-picker'
import * as ImageManipulator from 'expo-image-manipulator'
import * as MediaLibrary from 'expo-media-library'
import { ThemeColors, useTheme } from '../../contexts/ThemeContext'
import CustomButton from '../../components/CustomButton'
import MomentCard from '../../components/MomentCard'

type Moment = { uri: string; takenAt: Date; expiresAt: Date }

const HOURS_24 = 24 * 3600 * 1000

export const Momentos = () => {
  const { colors } = useTheme()
  const styles = getStyles(colors)
  const [moment, setMoment] = useState<Moment | null>(null)
  const [busy, setBusy] = useState(false)

  const takeMoment = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync()
    if (!perm.granted) {
      Alert.alert('Sin permiso', 'Activa la cámara en los ajustes del teléfono para enviar tu momento.')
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

      const now = new Date()
      // TODO Supabase: subir `small.uri` al bucket privado
      //   `${coupleId}/${yyyy-mm-dd}-${userId}.jpg` y guardar expires_at = now + 24 h.
      //   Una tarea programada (pg_cron / Edge Function) borra el archivo al vencer.
      setMoment({ uri: small.uri, takenAt: now, expiresAt: new Date(now.getTime() + HOURS_24) })
    } finally {
      setBusy(false)
    }
  }

  const saveToPhone = async () => {
    if (!moment) return
    const perm = await MediaLibrary.requestPermissionsAsync(true) // true = solo escritura
    if (!perm.granted) {
      Alert.alert('Sin permiso', 'Necesito permiso para guardar la foto en tu galería.')
      return
    }
    await MediaLibrary.saveToLibraryAsync(moment.uri)
    Alert.alert('Guardada', 'La foto quedó en tu galería.')
  }

  const timeLabel = moment
    ? 'HOY · ' + new Intl.DateTimeFormat('es', {
        hour: 'numeric', minute: '2-digit', hour12: true,
      }).format(moment.takenAt).toUpperCase()
    : 'AÚN SIN MOMENTO'

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.eyebrow}>MOMENTO DEL DÍA</Text>
          <Text style={styles.title}>Lo que ve tu pareja hoy</Text>
        </View>

        <MomentCard
          variant="polaroid"
          photoUri={moment?.uri}
          timeLabel={timeLabel}
          expiresAt={moment?.expiresAt}
        />

        <Text style={styles.note}>
          {moment
            ? 'La foto se borra a las 24 horas. Si quieres conservarla, guárdala en tu teléfono antes.'
            : 'Toma una foto de lo que estás viendo ahora. Tu pareja la recibe y desaparece en 24 horas.'}
        </Text>

        <View style={styles.actions}>
          {moment && (
            <View style={styles.half}>
              <CustomButton title="Guardar" variant="secondary" onPressButton={saveToPhone} />
            </View>
          )}
          <View style={moment ? styles.half : styles.full}>
            <CustomButton
              title={moment ? 'Nuevo momento' : 'Tomar momento'}
              variant="primary"
              disable={busy}
              onPressButton={takeMoment}
            />
          </View>
        </View>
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
    half: { flex: 1 },
    full: { flex: 1 },
  })