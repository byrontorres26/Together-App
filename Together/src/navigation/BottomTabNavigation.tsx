import {
    createBottomTabNavigator,
} from '@react-navigation/bottom-tabs';
import { useRoute, RouteProp } from '@react-navigation/native';
import { RootStackParamList } from './StackNavigation';
import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons';
import {Inicio} from '../screens/TabScreens/Inicio';
import { Momentos } from '../screens/TabScreens/Momentos';
import { Calendar } from '../screens/TabScreens/Calendar';
import { BlurView } from 'expo-blur';

export type TabsParamList = {
    Inicio: undefined,
    Momentos: undefined,
    Calendario: undefined
}

const Tab = createBottomTabNavigator<TabsParamList>()


export default function TabNavigator() {

    return (
        <Tab.Navigator screenOptions={{headerShown: false,tabBarTransparent: true ,  tabBarBackground: ()=> 
        (<BlurView tint="light" intensity={100}/>)}}>
            <Tab.Screen
                name="Inicio"
                component={Inicio}
                options={{
                    title: "Inicio",
                    tabBarIcon: ({ color, size }) => (
                        <MaterialDesignIcons name="home-heart" size={size} color={color} />
                    ),
                }}
            />

            <Tab.Screen
                name="Momentos"
                component={Momentos}
                options={{
                    title: "Momento",
                    tabBarIcon: ({ color, size }) => (
                        <MaterialDesignIcons name="camera-party-mode" size={size} color={color} />
                    ),
                }}
            />
            <Tab.Screen
                name="Calendario"
                component={Calendar}
                options={{
                    title: "Calendar",
                    tabBarIcon: ({ color, size }) => (
                        <MaterialDesignIcons name="calendar" size={size} color={color} />
                    ),
                }}
            />
        </Tab.Navigator>
    );
}