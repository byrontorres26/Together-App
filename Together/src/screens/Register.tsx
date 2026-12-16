import { View, Text, StyleSheet } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { ThemeColors, useTheme } from '../../src/contexts/ThemeContext'
import { i18n } from '../utils/i18n'
import { useLanguage } from '../contexts/LanguageContext'
import CustomButton from '../../src/components/CustomButton'
import CustomInput from '../components/CustomInput'
import { useState } from 'react'
import { NativeStackScreenProps } from '@react-navigation/native-stack'
import { RootStackParamList } from '../navigation/StackNavigation'
import { useAuth } from '../contexts/AuthContext'


type Props = NativeStackScreenProps<RootStackParamList, 'Register'>

export const Register = ({navigation}:Props) => {

    const { colors } = useTheme()
    const { language } = useLanguage()
  const t = (key: string, options?: object) => i18n.t(key, options)
    const styles = getStyles(colors)
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [name, setName] = useState('')
    const {register} = useAuth();

    const handleRegister = async ()=>{
        try{
        await register(email, password, name)
        navigation.navigate('Login') 
        } catch(error: any){console.log('Error al registrarse', error.message)}
    }

    return (
        <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>

            {/* Title */}
            <View style={styles.textBlock}>
                <Text style={styles.title}>
                    {t('register.title')}
                </Text>
            </View>

            {/* Email */}
            <View style={styles.inputs}>

                <Text style={styles.subtitle}>
                    {t('register.name')}
                </Text>
                <CustomInput
                    placeholder={t('register.namePlaceholder')}
                    onChangeText={setName}
                    variant='email'
                    value={name}
                />

                {/* Email */}
                <Text style={styles.subtitle}>
                    {t('register.email')}
                </Text>
                <CustomInput
                    placeholder={t('register.emailPlaceholder')}
                    onChangeText={setEmail}
                    variant='email'
                    value={email}
                />
                {/* Password */}
                <Text style={styles.subtitle}>
                    {t('register.password')}
                </Text>
                <CustomInput
                    placeholder={t('register.passwordPlaceholder')}
                    onChangeText={setPassword}
                    variant='password'
                    value={password}
                />
            </View>
            <View style={styles.button}>
                <CustomButton
                    title={t('register.submit')}
                    variant="primary"
                    onPressButton={handleRegister}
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
