import AsyncStorage from '@react-native-async-storage/async-storage'
import { createContext, ReactNode, useContext, useEffect, useState } from 'react'
import { i18n } from '../utils/i18n'

export type Language = 'es' | 'en'

type LanguageContextType = {
  language: Language
  setLanguage: (language: Language) => Promise<void>
}

const STORAGE_KEY = 'app.language'

const LanguageContext = createContext<LanguageContextType | undefined>(undefined)

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>('es')

  useEffect(() => {
    let active = true

    const loadLanguage = async () => {
      try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY)
        if (!active) return
        if (stored === 'es' || stored === 'en') {
          setLanguageState(stored)
          i18n.setLanguage(stored)
        }
      } catch {
        // Si falla la lectura, usamos el idioma por defecto.
      }
    }

    loadLanguage()

    return () => {
      active = false
    }
  }, [])

  const setLanguage = async (nextLanguage: Language) => {
    setLanguageState(nextLanguage)
    i18n.setLanguage(nextLanguage)
    await AsyncStorage.setItem(STORAGE_KEY, nextLanguage)
  }

  return (
    <LanguageContext.Provider value={{ language, setLanguage }}>
      {children}
    </LanguageContext.Provider>
  )
}

export function useLanguage() {
  const context = useContext(LanguageContext)
  if (!context) throw new Error('useLanguage debe usarse dentro de LanguageProvider')
  return context
}
