import { StyleSheet, Text, View } from 'react-native'
import { ThemeProvider } from './src/contexts/ThemeContext'
import { LanguageProvider } from './src/contexts/LanguageContext'
import { StackNavigator } from './src/navigation/StackNavigation'
import { NavigationContainer } from '@react-navigation/native'

import { YoungSerif_400Regular } from '@expo-google-fonts/young-serif'

import {
  Figtree_400Regular,
  Figtree_500Medium,
  Figtree_600SemiBold,
  Figtree_700Bold,
  Figtree_800ExtraBold,
} from '@expo-google-fonts/figtree'

import {
  DMMono_300Light,
  DMMono_400Regular,
  DMMono_500Medium,
} from '@expo-google-fonts/dm-mono'

import { useFonts } from 'expo-font'
import {
  SafeAreaProvider
} from 'react-native-safe-area-context';
import { AirmailStripe } from './src/components/Airmail'
import { AuthProvider, useAuth } from './src/contexts/AuthContext'
import { PairingProvider } from './src/contexts/PairingContext'

function RootNavigation() {
  const { loading } = useAuth()

  if (loading) return null

  return (
    <NavigationContainer>
      <StackNavigator />
    </NavigationContainer>
  )
}

export default function App() {
  const [loaded, error] = useFonts({
    YoungSerif_400Regular,

    Figtree_400Regular,
    Figtree_500Medium,
    Figtree_600SemiBold,
    Figtree_700Bold,
    Figtree_800ExtraBold,

    DMMono_300Light,
    DMMono_400Regular,
    DMMono_500Medium,
  })

  if (!loaded && !error) {
    return null
  }

return (
  <ThemeProvider>
    <LanguageProvider>
      <AuthProvider>
        <PairingProvider>
          <SafeAreaProvider>
            <AirmailStripe />
            <RootNavigation />
          </SafeAreaProvider>
        </PairingProvider>
      </AuthProvider>
    </LanguageProvider>
  </ThemeProvider>
)
}
