import { useCallback } from 'react'
import { AppState } from 'react-native'
import { useFocusEffect } from '@react-navigation/native'
import { subscribeToMoments } from '../../lib/moments'

// Recarga los momentos al entrar a la pantalla, cuando la pareja sube o borra
// una foto, y al volver a la app después de tenerla en segundo plano.
export function useMomentsSync(channelName: string, onChange: () => void) {
  useFocusEffect(
    useCallback(() => {
      onChange()

      const unsubscribe = subscribeToMoments(channelName, onChange)
      const appState = AppState.addEventListener('change', (state) => {
        if (state === 'active') onChange()
      })

      return () => {
        unsubscribe()
        appState.remove()
      }
    }, [channelName, onChange]),
  )
}
