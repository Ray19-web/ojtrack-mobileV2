import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as SplashScreen from 'expo-splash-screen';
import { Root } from './src/navigation/Root';

SplashScreen.preventAutoHideAsync().catch(() => {});
SplashScreen.setOptions({ duration: 420, fade: true });

export default function App() {
  return <SafeAreaProvider><Root onReady={() => SplashScreen.hide()} /></SafeAreaProvider>;
}
