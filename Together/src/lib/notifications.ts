import * as Notifications from 'expo-notifications'
import { AndroidImportance } from 'expo-notifications'
import Constants from 'expo-constants'
import { Platform } from 'react-native'
import { supabase } from './supabase'

// Muestra la notificación aunque la app esté abierta
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
})

// Token de este teléfono, para borrarlo al cerrar sesión
let currentToken: string | null = null

export type SendResult = { ok: boolean; reason?: string }

export async function registerForPushNotifications(): Promise<string | null> {
  try {
    // En Android 13+ el canal debe existir antes de pedir el permiso
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Together',
        importance: AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
      })
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync()
    let finalStatus = existingStatus

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync()
      finalStatus = status
    }

    if (finalStatus !== 'granted') {
      console.log('Permiso de notificaciones denegado')
      return null
    }

    const projectId =
      Constants.easConfig?.projectId ??
      Constants.expoConfig?.extra?.eas?.projectId

    if (!projectId) {
      console.log('No se encontró el EAS Project ID')
      return null
    }

    const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data

    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return null

    const { error } = await supabase
      .from('push_tokens')
      .upsert(
        {
          user_id: session.user.id,
          expo_push_token: token,
          platform: Platform.OS,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'expo_push_token' },
      )

    if (error) {
      console.log('Error guardando token:', error.message)
      return null
    }

    currentToken = token
    return token
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e)
    if (message.includes('Expo Go')) {
      console.log('Push: Expo Go no soporta notificaciones. Prueba con un development build o un APK.')
    } else {
      console.log('Push:', message)
    }
    return null
  }
}

// Llámala justo antes de logout(), mientras la sesión sigue activa
export async function unregisterPush() {
  if (!currentToken) return
  await supabase.from('push_tokens').delete().eq('expo_push_token', currentToken)
  currentToken = null
}

// Botón "Pienso en ti"
export async function sendThinkingOfYou(): Promise<SendResult> {
  const { data, error } = await supabase.functions.invoke('send-push-notification')

  if (error) {
    console.log('Pienso en ti:', error.message)
    return { ok: false, reason: 'error' }
  }

  return (data as SendResult | null) ?? { ok: false, reason: 'error' }
}

// Preferencia del Switch en Settings
export async function getThinkingPref(): Promise<boolean> {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) return true
  const { data } = await supabase
    .from('notification_prefs')
    .select('notify_thinking')
    .eq('user_id', session.user.id)
    .maybeSingle()
  return data?.notify_thinking ?? true
}

export async function setThinkingPref(value: boolean) {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) return
  await supabase
    .from('notification_prefs')
    .upsert({ user_id: session.user.id, notify_thinking: value })
}