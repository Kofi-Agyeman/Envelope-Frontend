import { Tabs } from 'expo-router/js-tabs';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import React, { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Icon, type IconName } from '@/components/Icon';
import type { Palette } from '@/constants/theme';
import { layout } from '@/constants/layout';
import { fontFamily } from '@/constants/typography';
import { useThemedStyles, useTheme } from '@/store/theme';
import { haptics } from '@/utils/haptics';

const TAB_ICONS: Record<string, IconName> = {
  index: 'home',
  envelopes: 'envelope',
  activity: 'activity',
  profile: 'profile',
};

const PILL_WIDTH = 58;

/** The tab icon, which gives a small spring bounce when its tab is selected. */
function TabIcon({ name, focused, color }: { name: IconName; focused: boolean; color: string }) {
  const scale = useSharedValue(1);

  useEffect(() => {
    if (!focused) return;
    scale.set(
      withSequence(
        withTiming(0.82, { duration: 90 }),
        withSpring(1, { damping: 8, stiffness: 260, mass: 0.6 }),
      ),
    );
  }, [focused, scale]);

  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Animated.View style={animated}>
      <Icon name={name} size={22} color={color} strokeWidth={focused ? 2.2 : 1.8} />
    </Animated.View>
  );
}

function TabBar({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(insets.bottom, Platform.OS === 'ios' ? 6 : 10);
  const [tabWidth, setTabWidth] = useState(0);
  const pillX = useSharedValue(0);

  // The highlight glides to the selected tab instead of jumping there.
  useEffect(() => {
    if (tabWidth === 0) return;
    pillX.set(withSpring(state.index * tabWidth, { damping: 18, stiffness: 190, mass: 0.8 }));
  }, [pillX, state.index, tabWidth]);

  const pillStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: pillX.value }],
  }));

  return (
    <View style={[styles.bar, { paddingBottom: bottomPad }]} accessibilityRole="tablist">
      <View
        style={styles.inner}
        onLayout={(e) => {
          const width = e.nativeEvent.layout.width / state.routes.length;
          if (tabWidth === 0) pillX.set(state.index * width);
          setTabWidth(width);
        }}
      >
        {tabWidth > 0 ? (
          <Animated.View
            pointerEvents="none"
            style={[styles.pill, { left: tabWidth / 2 - PILL_WIDTH / 2 }, pillStyle]}
          />
        ) : null}
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const label =
            typeof options.tabBarLabel === 'string'
              ? options.tabBarLabel
              : options.title ?? route.name;
          const focused = state.index === index;
          const icon = TAB_ICONS[route.name] ?? TAB_ICONS.index;

          return (
            <Pressable
              key={route.key}
              onPress={() => {
                const event = emitter.emit({
                  type: 'tabPress',
                  target: route.key,
                  canPreventDefault: true,
                });
                if (!focused && !event.defaultPrevented) {
                  haptics.light();
                  navigateToTab(route.key);
                }
              }}
              style={({ pressed }) => [styles.item, pressed && !focused && styles.itemPressed]}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={label}
            >
              <TabIcon
                name={icon}
                focused={focused}
                color={focused ? colors.text : colors.textMuted}
              />
              <Text style={[styles.label, focused && styles.labelActive]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function TabsLayout() {
  const { colors } = useTheme();
  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarLabel: 'Home' }} />
      <Tabs.Screen name="envelopes" options={{ title: 'Envelopes', tabBarLabel: 'Envelopes' }} />
      <Tabs.Screen name="activity" options={{ title: 'Activity', tabBarLabel: 'Activity' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarLabel: 'Profile' }} />
    </Tabs>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    bar: {
      backgroundColor: colors.surface,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.borderStrong,
    },
    inner: {
      flexDirection: 'row',
      maxWidth: layout.maxContentWidth,
      width: '100%',
      alignSelf: 'center',
    },
    item: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 3,
      paddingTop: 10,
      paddingBottom: 2,
      minHeight: layout.minTouchTarget + 10,
    },
    itemPressed: {
      opacity: 0.6,
    },
    pill: {
      position: 'absolute',
      top: 5,
      width: PILL_WIDTH,
      height: 32,
      borderRadius: 16,
      backgroundColor: colors.primaryMuted,
    },
    label: {
      fontFamily: fontFamily.medium,
      fontSize: 11,
      lineHeight: 14,
      color: colors.textMuted,
    },
    labelActive: {
      fontFamily: fontFamily.semibold,
      color: colors.text,
    },
  });
