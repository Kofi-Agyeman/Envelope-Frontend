import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider as NavigationThemeProvider,
} from 'expo-router';
import { Redirect, useSegments } from 'expo-router';
import { Stack } from 'expo-router/stack';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  Inter_800ExtraBold,
  Inter_900Black,
} from '@expo-google-fonts/inter';
import { ThemeProvider, useTheme } from '@/store/theme';
import { AuthProvider, useAuth } from '@/store/auth';
import { DataProvider } from '@/store/data';
import { setHapticsEnabled } from '@/utils/haptics';
import { IntroSplash } from '@/components/IntroSplash';
import { AppLock } from '@/components/AppLock';

// Keep the native splash up until the intro animation has drawn its first
// frame (it starts from the same picture), instead of flashing a blank screen
// while fonts load.
SplashScreen.preventAutoHideAsync().catch(() => {});

// Once per launch. The root layout can mount again (signing in rebuilds the
// navigator tree), and that must not replay the intro.
let introPlayed = false;

const animations = {
  headerShown: false,
  animation: 'slide_from_right',
} as const;

/**
 * Only the signed-in tree lives in this navigator. `(tabs)/index` owns the `/`
 * path, which is why there is no `app/index.tsx` — two files claiming `/`
 * would make expo-router silently pick one.
 */
function AppNavigator() {
  const { preferences } = useAuth();
  const { colors } = useTheme();

  return (
    <Stack
      initialRouteName={preferences.hasSeenOnboarding ? '(tabs)' : 'onboarding'}
      screenOptions={{ ...animations, contentStyle: { backgroundColor: colors.background } }}
    >
      <Stack.Screen
        name="onboarding"
        options={{ gestureEnabled: false, animation: 'fade' }}
      />
      <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
      <Stack.Screen name="send" options={{ animation: 'slide_from_bottom' }} />
      <Stack.Screen
        name="envelope/created"
        options={{ gestureEnabled: false, animation: 'fade' }}
      />
      <Stack.Screen
        name="envelope/[id]"
        options={{ animation: 'slide_from_bottom' }}
      />
        <Stack.Screen name="account" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="change-password" options={{ animation: 'slide_from_right' }} />
    </Stack>
  );
}

function AuthNavigator() {
  const { colors } = useTheme();

  return (
    <Stack
      screenOptions={{
        ...animations,
        animation: 'fade',
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="(auth)" />
    </Stack>
  );
}

function RootNavigator() {
  const { status, preferences } = useAuth();
  const { colors, scheme } = useTheme();
  const segments = useSegments();
  const isDark = scheme === 'dark';

  React.useEffect(() => {
    setHapticsEnabled(preferences.hapticFeedback);
  }, [preferences.hapticFeedback]);

  const navigationTheme = React.useMemo(() => {
    const base = isDark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        background: colors.background,
        card: colors.background,
        text: colors.text,
        border: colors.border,
        primary: colors.primary,
      },
    };
  }, [isDark, colors]);

  if (status === 'loading') {
    return <View style={{ flex: 1, backgroundColor: colors.background }} />;
  }

  // Signing in must actively move the URL, not just swap the tree below it.
  // Both navigators render a <Stack> in the same position, so React reuses the
  // existing one and the router stays parked on /login, which the signed-in
  // stack does not own. Redirecting first is what makes the transition
  // immediate instead of requiring an app restart.
  if (status === 'signed-in' && segments[0] === '(auth)') {
    return (
      <Redirect
        href={preferences.hasSeenOnboarding ? '/(tabs)' : '/onboarding'}
      />
    );
  }

  // The mirror case: a session that has ended must not leave the user sitting
  // on a protected screen. Sign-out navigates explicitly, so this only covers
  // a session that expires mid-use.
  if (status === 'signed-out' && segments[0] !== '(auth)') {
    return <Redirect href="/(auth)/login" />;
  }

  // A key tied to the auth state forces React to discard the outgoing
  // navigator and build the incoming one. Without it the two <Stack>s are
  // reconciled as the same component and the stale route tree survives.
  const navigatorKey = status;

  return (
    <NavigationThemeProvider value={navigationTheme}>
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        {status === 'signed-out' ? (
          <AuthNavigator key={navigatorKey} />
        ) : (
          <AppNavigator key={navigatorKey} />
        )}
      </View>
    </NavigationThemeProvider>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Inter_800ExtraBold,
    Inter_900Black,
  });
  const [introVisible, setIntroVisible] = React.useState(() => !introPlayed);
  const endIntro = React.useCallback(() => setIntroVisible(false), []);
  const ready = fontsLoaded || !!fontError;

  React.useEffect(() => {
    if (ready) introPlayed = true;
  }, [ready]);

  // Safety net: never leave the native splash up if the intro cannot draw.
  React.useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(() => SplashScreen.hide(), 3000);
    return () => clearTimeout(timer);
  }, [ready]);

  if (!ready) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <AuthProvider>
            <DataProvider>
              <RootNavigator />
            </DataProvider>
            <AppLock deferPrompt={introVisible} />
          </AuthProvider>
          {introVisible ? <IntroSplash onDone={endIntro} /> : null}
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}