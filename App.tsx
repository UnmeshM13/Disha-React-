import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Colors, Mono } from './src/theme/colors';
import MapScreen from './src/screens/MapScreen';
import PortsScreen from './src/screens/PortsScreen';
import WeatherScreen from './src/screens/WeatherScreen';
import SavedScreen from './src/screens/SavedScreen';
import OfflineMapsScreen from './src/screens/OfflineMapsScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import { AlertModal } from './src/components/AlertModal';
import { LoadingScreen } from './src/components/LoadingScreen';
import { useGPSStore } from './src/store/gpsStore';
import { useAlertStore } from './src/store/alertStore';
import { startGPS } from './src/services/gps';
import { BoundaryChecker } from './src/services/boundaries';
import { setupNotifications, triggerBoundaryAlert, stopSound } from './src/services/notifications';
import boundariesData from './src/data/boundaries.json';

const Tab = createBottomTabNavigator();

const ICONS: Record<string, keyof typeof MaterialCommunityIcons.glyphMap> = {
  Map: 'map-outline', Ports: 'anchor', Weather: 'weather-windy',
  Saved: 'bookmark-outline', Offline: 'cloud-off-outline', Settings: 'cog-outline',
};

export default function App() {
  const setPosition = useGPSStore((state) => state.setPosition);
  const alert = useAlertStore((state) => state.alert);
  const clearAlert = useAlertStore((state) => state.clear);
  const [boundaryChecker] = useState(() => new BoundaryChecker(boundariesData as any));
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let subscription: { remove: () => void } | null = null;
    let cancelled = false;

    async function initApp() {
      try {
        await setupNotifications();

        boundaryChecker.onEnter = (name, type) => triggerBoundaryAlert(name, type, 'ENTER');
        boundaryChecker.onExit = (name, type) => triggerBoundaryAlert(name, type, 'EXIT');

        const sub = await startGPS((pos) => {
          setPosition(pos);
          boundaryChecker.check(pos.lat, pos.lon);
        });
        // If the app unmounted while we were awaiting, stop the watcher straight away.
        if (cancelled) sub?.remove();
        else subscription = sub;
      } catch (e) {
        console.warn('Startup failed:', e); // never leave the user on the splash screen
      } finally {
        setIsLoading(false);
      }
    }

    initApp();

    return () => {
      cancelled = true;
      subscription?.remove();
      stopSound();
    };
  }, [setPosition, boundaryChecker]);

  if (isLoading) {
    return <LoadingScreen onComplete={() => setIsLoading(false)} />;
  }

  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          tabBarIcon: ({ color, size }) => <MaterialCommunityIcons name={ICONS[route.name]} size={size} color={color} />,
          tabBarLabelStyle: { fontFamily: Mono, fontSize: 10, fontWeight: '700', textTransform: 'uppercase' },
          tabBarStyle: { backgroundColor: Colors.panel, borderTopWidth: 0 },
          tabBarActiveTintColor: Colors.accent,
          tabBarInactiveTintColor: Colors.subtext,
          headerShown: false,
        })}
      >
        <Tab.Screen name="Map" component={MapScreen} />
        <Tab.Screen name="Ports" component={PortsScreen} />
        <Tab.Screen name="Weather" component={WeatherScreen} />
        <Tab.Screen name="Saved" component={SavedScreen} />
        <Tab.Screen name="Offline" component={OfflineMapsScreen} />
        <Tab.Screen name="Settings" component={SettingsScreen} />
      </Tab.Navigator>

      {alert && <AlertModal isVisible {...alert} onClose={() => { stopSound(); clearAlert(); }} />}
    </NavigationContainer>
  );
}
