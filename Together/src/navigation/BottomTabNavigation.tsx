import {
    createBottomTabNavigator,
} from '@react-navigation/bottom-tabs';
import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons';
import {Inicio} from '../screens/TabScreens/Inicio';
import { Momentos } from '../screens/TabScreens/Momentos';

import Calendario from '../screens/TabScreens/Calendario';
import { Settings } from '../screens/TabScreens/Settings';
import { useTheme } from '../contexts/ThemeContext';
import { i18n } from '../utils/i18n'
import { useLanguage } from '../contexts/LanguageContext';

export type TabsParamList = {
    Inicio: undefined,
    Momentos: undefined,
    Calendario: undefined
    Settings: undefined
}

const Tab = createBottomTabNavigator<TabsParamList>()


export default function TabNavigator() {
    const { colors } = useTheme()
  const { language } = useLanguage() // suscribe la pantalla al cambio de idioma
  const t = (key: string, options?: object) => i18n.t(key, options)
    return (
        <Tab.Navigator
            screenOptions={{
                headerShown: false,
                tabBarStyle: {
                    backgroundColor: colors.background,
                    borderTopColor: colors.offsetwhite,
                },
                tabBarActiveTintColor: colors.primaryred,
                tabBarInactiveTintColor: colors.textSecondary,
            }}
        >
            <Tab.Screen
                name="Inicio"
                component={Inicio}
                options={{
                    title: t('tabs.home'),
                    tabBarIcon: ({ color, size }) => (
                        <MaterialDesignIcons name="home-heart" size={size} color={color} />
                    ),
                }}
            />

            <Tab.Screen
                name="Momentos"
                component={Momentos}
                options={{
                    title: t('tabs.moments'),
                    tabBarIcon: ({ color, size }) => (
                        <MaterialDesignIcons name="camera-party-mode" size={size} color={color} />
                    ),
                }}
            />
            <Tab.Screen
                name="Calendario"
                component={Calendario}
                options={{
                    title: t('tabs.calendar'),
                    tabBarIcon: ({ color, size }) => (
                        <MaterialDesignIcons name="calendar" size={size} color={color} />
                    ),
                }}
            />
                        <Tab.Screen
                name="Settings"
                component={Settings}
                options={{
                    title: t('tabs.settings'),
                    tabBarIcon: ({ color, size }) => (
                        <MaterialDesignIcons name="nut" size={size} color={color} />
                    ),
                }}
            />
        </Tab.Navigator>
    );
}
