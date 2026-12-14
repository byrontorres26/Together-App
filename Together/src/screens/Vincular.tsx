import { useCallback, useEffect, useRef, useState } from 'react'
import { View, Text, TextInput, Pressable, Share, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, Alert } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import * as Clipboard from 'expo-clipboard'
import { ThemeColors, useTheme } from '../../src/contexts/ThemeContext'
import CustomButton from '../../src/components/CustomButton'
import { RootStackParamList } from '../navigation/StackNavigation'
import { NativeStackScreenProps } from '@react-navigation/native-stack'
import { usePairing } from '../contexts/PairingContext'

type Props = NativeStackScreenProps<RootStackParamList, 'Vincular'>

export default function Vincular({ navigation }: Props) {
  const { colors } = useTheme()
  const styles = getStyles(colors)
  const { code, partnerId, linking, error, linkPartner } = usePairing()
  const [partnerCode, setPartnerCode] = useState('')
  const hasNavigated = useRef(false)

  const goToMain = useCallback(() => {
    if (hasNavigated.current) return

    hasNavigated.current = true
    navigation.replace('MainTabs')
  }, [navigation])

  useEffect(() => {
    if (partnerId) goToMain()
  }, [goToMain, partnerId])

  useEffect(() => {
    if (error) Alert.alert('Error', error)
  }, [error])

  const sendCode = () => {
    if (!code) return

    Share.share({ message: `Vincúlate conmigo en Together. Mi código es ${code}` })
  }

  //EXPO CLIPBOARD FUNCIONA PARA PODER COPIAR AL PORTAPAPELES DE UNA VEZ EN EL CELULAR
  const copyCode = () => {
    if (!code) return

    Clipboard.setStringAsync(code)
  }

  const onChangeCode = (text: string) => {
    //validacion pa evitar que se rompa
    const clean = text.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 6)
    setPartnerCode(clean.length > 3 ? `${clean.slice(0, 3)}-${clean.slice(3)}` : clean)
  }

  const handlevincular = async () => {
    if (partnerCode.length < 7 || !code || linking) return

    try {
      await linkPartner(partnerCode)
      Alert.alert('Vinculación exitosa', 'Ya están juntos en Together.', [
        { text: 'Continuar', onPress: goToMain },
      ])
    } catch (error) {
      Alert.alert('No se pudo vincular', getLinkErrorMessage(error))
    }
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <SafeAreaView style={styles.screen} edges={['bottom']}>
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={styles.scroll}>
          <Pressable
            onPress={() => navigation.navigate('Welcome')}
            accessibilityLabel="Volver"
            style={styles.back}
            hitSlop={8}
          >
            <Text style={styles.backIcon}>‹</Text>
          </Pressable>

          <View style={styles.textBlock}>
            <Text style={styles.title}>Vincula a tu pareja</Text>
            <Text style={styles.subtitle}>
              Compartan un código y listo. Solo ustedes dos verán lo que haya dentro.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.label}>TU CÓDIGO</Text>
            <View style={styles.codeBox}>
              <Pressable onPress={copyCode} style={styles.codeTap}>
                <Text style={styles.code}>{code || '___-___'}</Text>
              </Pressable>
              <Pressable onPress={sendCode} style={styles.sendBtn}>
                <Text style={styles.sendText}>Enviar</Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.divider}>
            <View style={styles.line} />
            <Text style={styles.label}>O</Text>
            <View style={styles.line} />
          </View>

          <View style={styles.section}>
            <Text style={styles.label}>CÓDIGO DE TU PAREJA</Text>
            <TextInput
              value={partnerCode}
              onChangeText={onChangeCode}
              placeholder="___-___"
              placeholderTextColor={colors.primarydark + '80'}
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={7}
              style={styles.input}
            />
          </View>

          <View style={styles.bottom}>
            <CustomButton
              title={linking ? 'Vinculando...' : 'Vincular'}
              variant="primary"
              disable={partnerCode.length < 7 || !code || linking}
              onPressButton={handlevincular}
            />
            <Text style={styles.note}>
              El código se desactiva cuando ambos se vinculan.
            </Text>
          </View>
        </ScrollView>
      </SafeAreaView>
    </KeyboardAvoidingView>

  )
}

const getLinkErrorMessage = (error: unknown) => {
  let message = ''

  if (typeof error === 'object' && error !== null && 'message' in error) {
    message = String((error as { message: unknown }).message)
  }

  if (message.includes('CODIGO_INVALIDO')) {
    return 'Ese código no existe. Revísalo e intenta de nuevo.'
  }

  if (message.includes('CODIGO_YA_USADO')) {
    return 'Ese código ya fue usado.'
  }

  if (message.includes('YA_VINCULADO')) {
    return 'Ya hay una vinculación activa.'
  }

  if (message.includes('SIN_CODIGO')) {
    return 'Tu código no está listo. Vuelve a abrir la pantalla.'
  }

  return 'Ocurrió un error. Intenta de nuevo.'
}

const getStyles = (c: ThemeColors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background, paddingHorizontal: 28 },
    back: { width: 44, height: 44, justifyContent: 'center', marginLeft: -8 },
    backIcon: { fontSize: 36, color: c.primarydark, lineHeight: 40 },
    textBlock: { gap: 12, marginTop: 8 },
    title: {
      fontFamily: 'YoungSerif_400Regular',
      fontSize: 36,
      lineHeight: 39,
      color: c.primarydark,
    },
    scroll: {
      flexGrow: 1,
      paddingHorizontal: 10,
      paddingBottom: 12,
      gap: 10
    },
    subtitle: {
      fontFamily: 'Figtree_400Regular',
      fontSize: 16,
      lineHeight: 24,
      color: c.primarydark,
      opacity: 0.75,
    },
    section: { gap: 10, marginTop: 28 },
    label: {
      fontFamily: 'DMMono_400Regular',
      fontSize: 12,
      letterSpacing: 2,
      color: c.primarydark,
      opacity: 0.7,
    },
    codeBox: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: c.card,
      borderWidth: 1.5,
      borderStyle: 'dashed',
      borderColor: c.primarydark,
      borderRadius: 6,
      paddingVertical: 18,
      paddingHorizontal: 20,
    },
    codeTap: { flex: 1 },
    code: {
      fontFamily: 'DMMono_500Medium',
      fontSize: 30,
      letterSpacing: 3,
      color: c.primarydark,
    },
    sendBtn: {
      height: 44,
      paddingHorizontal: 16,
      borderRadius: 10,
      backgroundColor: c.primaryred,
      justifyContent: 'center',
    },
    sendText: { fontFamily: 'Figtree_700Bold', fontSize: 15, color: c.card },
    divider: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 28 },
    line: { flex: 1, height: 1.5, backgroundColor: c.primarydark, opacity: 0.2 },
    input: {
      height: 60,
      paddingHorizontal: 18,
      borderWidth: 1.5,
      borderColor: c.primarydark,
      borderRadius: 10,
      backgroundColor: c.card,
      color: c.primarydark,
      fontFamily: 'DMMono_500Medium',
      fontSize: 24,
      letterSpacing: 3,
    },
    bottom: { marginTop: 'auto', gap: 14, paddingBottom: 12 },
    note: {
      textAlign: 'center',
      fontFamily: 'Figtree_400Regular',
      fontSize: 14,
      color: c.primarydark,
      opacity: 0.7,
    },
  })
