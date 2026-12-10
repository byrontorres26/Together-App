import { useEffect } from 'react'
import {createNativeStackNavigator} from '@react-navigation/native-stack'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { Login } from '../screens/Login'
import Welcome from '../screens/Welcome'
import { Register } from '../screens/Register'
import Vincular from '../screens/Vincular'
import TabNavigator from './BottomTabNavigation'
import { useAuth } from '../contexts/AuthContext'
import { usePairing } from '../contexts/PairingContext'

export type RootStackParamList = {
    Welcome: undefined,
    Login : undefined,
    Register: undefined,
    MainTabs: undefined,
    Vincular: undefined,

}

const Stack = createNativeStackNavigator<RootStackParamList>()

const MainTabsScreen = ({ navigation }: NativeStackScreenProps<RootStackParamList, 'MainTabs'>) => {
    const { user } = useAuth()
    const { partnerId, loading } = usePairing()

    useEffect(() => {
        if (user && !loading && !partnerId) {
            navigation.replace('Vincular')
        }
    }, [loading, navigation, partnerId, user])

    return <TabNavigator />
}

export const StackNavigator = () => {
    const { user } = useAuth()

    return(
        <Stack.Navigator
        initialRouteName={user ? 'Vincular' : 'Welcome'}
        screenOptions={{headerShown: false}}>
            <Stack.Screen name = 'Welcome' component={Welcome}/>
            <Stack.Screen name = 'Login' component={Login}/>
            <Stack.Screen name = 'Register' component={Register}/>
            <Stack.Screen name = 'Vincular' component={Vincular}/>
            <Stack.Screen name = 'MainTabs' component={MainTabsScreen}/>
        </Stack.Navigator>

    )

}