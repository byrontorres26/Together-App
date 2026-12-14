import { View, Text, StyleSheet, Alert } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { ThemeColors, useTheme } from '../../src/contexts/ThemeContext'
import CustomButton from '../../src/components/CustomButton'
import CustomInput from '../components/CustomInput'
import { useState } from 'react'
import { RootStackParamList } from '../navigation/StackNavigation'
import { NativeStackScreenProps } from '@react-navigation/native-stack'
import { useAuth } from '../contexts/AuthContext'

type Props = NativeStackScreenProps<RootStackParamList, 'Login'>

export const Login = ({navigation}: Props) => {

    const { colors } = useTheme()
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
             Alert.alert('Error al iniciar sesión', 'Correo o contraseña incorrectos. Verifica tus credenciales e inténtalo nuevamente.')
        }

    }


    return (
        <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>

            {/* Title */}
            <View style={styles.textBlock}>
                <Text style={styles.title}>
                    Inicia Sesion
                </Text>
            </View>

            {/* Email */}
            <View style={styles.inputs}>
                <Text style={styles.subtitle}>
                    Correo:
                </Text>
                <CustomInput
                    placeholder='example@email.com'
                    onChangeText={setEmail}
                    variant='email'
                    value={email}
                />
                <Text style={styles.subtitle}>
                    Contrasena:
                </Text>
                <CustomInput
                    placeholder='Ingresa tu contrasena'
                    onChangeText={setPassword}
                    variant='password'
                    value={password}
                />
            </View>
                            <View style={styles.button}>
                    <CustomButton
                        title="Iniciar Sesion"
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
