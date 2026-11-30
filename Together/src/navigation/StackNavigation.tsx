import {createNativeStackNavigator} from '@react-navigation/native-stack'
import { Login } from '../screens/Login'
import Welcome from '../screens/Welcome'
import { Register } from '../screens/Register'
import Vincular from '../screens/Vincular'
import TabNavigator from './BottomTabNavigation'

export type RootStackParamList = {
    Welcome: undefined,
    Login : undefined,
    Register: undefined,
    MainTabs: undefined,
    Vincular: undefined,

}

const Stack = createNativeStackNavigator<RootStackParamList>()

export const StackNavigator = () => {
    return(
        <Stack.Navigator
        initialRouteName='Welcome'
        screenOptions={{headerShown: false}}>
            <Stack.Screen name = 'Welcome' component={Welcome}/>
            <Stack.Screen name = 'Login' component={Login}/>
            <Stack.Screen name = 'Register' component={Register}/>
            <Stack.Screen name = 'Vincular' component={Vincular}/>
            <Stack.Screen name = 'MainTabs' component={TabNavigator}/>
        </Stack.Navigator>

    )

}