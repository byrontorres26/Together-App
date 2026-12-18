import { View, Text, StyleSheet } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { ThemeColors, useTheme } from '../../src/contexts/ThemeContext'
import { i18n } from '../utils/i18n'
import { useLanguage } from '../contexts/LanguageContext'
import CustomButton from '../../src/components/CustomButton'
import { WelcomeIllustration } from '../../src/components/WelcomeIllustration'
import { RootStackParamList } from '../navigation/StackNavigation'
import { NativeStackScreenProps } from '@react-navigation/native-stack'

type Props = NativeStackScreenProps<RootStackParamList, 'Welcome'>

export default function Welcome({navigation}:Props) {
  const { colors } = useTheme()
  const { language } = useLanguage()
  const t = (key: string, options?: object) => i18n.t(key, options)
  const styles = getStyles(colors)

  const handleLogin = () => navigation.navigate('Login')
  const handleRegister = () => navigation.navigate('Register')

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <View style={styles.topRow}>
        <Text style={styles.mono}>{t('welcome.airmail')}</Text>

        <Text style={styles.stamp}>{t('welcome.stamp')}</Text>
      </View>

      {/* Illustration */}
      <WelcomeIllustration
        ink={colors.primaryblue}
        soft={colors.primarydark}
        blue={colors.primarydark}
        red={colors.primaryred}
      />

      {/* Text */}
      <View style={styles.textBlock}>
        <Text style={styles.title}>
          {t('welcome.title')}
        </Text>

        <Text style={styles.subtitle}>
          {t('welcome.subtitle')}
        </Text>
      </View>

      {/* Botones */}
      <View style={styles.buttons}>
        <CustomButton
          title={t('welcome.createAccount')}
          variant="primary"
          onPressButton={handleRegister}
        />

        <CustomButton
          title={t('welcome.haveAccount')}
          variant="secondary"
          onPressButton={handleLogin}
        />
      </View>
    </SafeAreaView>
  )
}

const getStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.background,
      paddingHorizontal: 28,
    },

    topRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingTop: 16,
    },

    mono: {
      fontFamily: 'DMMono_400Regular',
      fontSize: 12,
      letterSpacing: 2,
      color: colors.primarydark,
      opacity: 0.7,
    },

    stamp: {
      fontFamily: 'DMMono_400Regular',
      fontSize: 12,
      letterSpacing: 1.5,
      color: colors.primaryred,
      borderWidth: 1.5,
      borderColor: colors.primaryred,
      paddingVertical: 4,
      paddingHorizontal: 8,
    },

    textBlock: {
      gap: 14,
      marginTop: 8,
    },

    title: {
      fontFamily: 'YoungSerif_400Regular',
      fontSize: 46,
      lineHeight: 48,
      color: colors.primarydark,
    },

    subtitle: {
      fontFamily: 'Figtree_400Regular',
      fontSize: 17,
      lineHeight: 25,
      color: colors.primarydark,
      opacity: 0.75,
    },

    buttons: {
      marginTop: 'auto',
      gap: 12,
      paddingBottom: 12,
    },
  })
