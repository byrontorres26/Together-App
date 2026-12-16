import { View, Text, StyleSheet, Alert } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { ThemeColors, useTheme } from '../../src/contexts/ThemeContext'
import { i18n } from '../utils/i18n'
import { useLanguage } from '../contexts/LanguageContext'
import CustomButton from '../../src/components/CustomButton'
import CustomInput from '../components/CustomInput'
import { useState } from 'react'
import { RootStackParamList } from '../navigation/StackNavigation'
import { NativeStackScreenProps } from '@react-navigation/native-stack'
import { useAuth } from '../contexts/AuthContext'

type Props = NativeStackScreenProps<RootStackParamList, 'Login'>

export const Login = ({navigation}: Props) => {

    const { colors } = useTheme()
    const { language } = useLanguage()
  const t = (key: string, options?: object) => i18n.t(key, options)
    const styles = getStyles(colors)
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const {login} = useAuth();

    const handleLogin = async() =>{
        try{
            await login(email, password)
            navigation.navigate('Vincular') 
        } catch(error:any){
            console.log('Error iniciando sesion', error.message)
             Alert.alert(t('login.errorTitle'), t('login.errorMessage'))
        }

    }


    return (
        <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>

            {/* Title */}
            <View style={styles.textBlock}>
                <Text style={styles.title}>
                    {t('login.title')}
                </Text>
            </View>

            {/* Email */}
            <View style={styles.inputs}>
                <Text style={styles.subtitle}>
                    {t('login.email')}
                </Text>
                <CustomInput
                    placeholder={t('login.emailPlaceholder')}
                    onChangeText={setEmail}
                    variant='email'
                    value={email}
                />
                <Text style={styles.subtitle}>
                    {t('login.password')}
                </Text>
                <CustomInput
                    placeholder={t('login.passwordPlaceholder')}
                    onChangeText={setPassword}
                    variant='password'
                    value={password}
                />
            </View>
                            <View style={styles.button}>
                    <CustomButton
                        title={t('login.submit')}
                        variant="primary"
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

        textBlock: {
            marginTop: 60,
            marginBottom: 32,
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

        inputs: {
            gap: 8,
        },

        button: {
            marginTop: 24,
            paddingBottom: 12,
        },
    })
