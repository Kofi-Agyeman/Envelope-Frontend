import { Tabs } from 'expo-router/js-tabs';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import React, { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Icon, type IconName } from '@/components/Icon';
import type { Palette } from '@/constants/theme';
import { layout, spacing } from '@/constants/layout';
import { fontFamily } from '@/constants/typography';
import { useThemedStyles, useTheme } from '@/store/theme';
import { haptics } from '@/utils/haptics';

const TAB_ICONS: Record<string, IconName> = {
  index: 'home',
  envelopes: 'envelopeLink',
  activity: 'activity',
  profile: 'profileCircle',
};

/** Gap between the capsule's edge and the highlight inside it. */
const INSET = 4;

/** Frosts the content behind the bar where the platform can do it in CSS. */
const webBlur =
  Platform.OS === 'web'
    ? ({ backdropFilter: 'blur(22px) saturate(160%)' } as unknown as ViewStyle)
    : null;

/** The tab icon, which gives a small spring bounce when its tab is selected. */
function TabIcon({ name, focused, color }: { name: IconName; focused: boolean; color: string }) {
  const scale = useSharedValue(1);

  useEffect(() => {
    if (!focused) return;
    scale.set(
      withSequence(
        withTiming(0.86, { duration: 90 }),
        withSpring(1, { damping: 9, stiffness: 260, mass: 0.6 }),
      ),
    );
  }, [focused, scale]);

  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Animated.View style={animated}>
      <Icon name={name} size={22} color={color} strokeWidth={focused ? 2 : 1.7} />
    </Animated.View>
  );
}

/**
 * A floating capsule in the style of the current iOS tab bar: detached from
 * the screen edges, centred, with content scrolling underneath and a rounded
 * highlight that slides to the selected tab, stretching a little on the way.
 */
function TabBar({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const reduce = useReducedMotion();
  const [tabWidth, setTabWidth] = useState(0);
  const highlightX = useSharedValue(0);
  const stretch = useSharedValue(1);

  useEffect(() => {
    if (tabWidth === 0) return;
    const target = state.index * tabWidth;
    if (reduce) {
      highlightX.set(target);
      return;
    }
    highlightX.set(withSpring(target, { damping: 20, stiffness: 210, mass: 0.8 }));
    stretch.set(
      withSequence(withTiming(1.1, { duration: 110 }), withSpring(1, { damping: 13, stiffness: 220 })),
    );
  }, [highlightX, reduce, state.index, stretch, tabWidth]);

  const highlightStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: highlightX.value }, { scaleX: stretch.value }],
  }));

  return (
    <View
      pointerEvents="box-none"
      style={[styles.dock, { paddingBottom: Math.max(insets.bottom, spacing.md) + spacing.xs }]}
    >
      <View style={[styles.capsule, webBlur]} accessibilityRole="tablist">
        <View
          style={styles.row}
          onLayout={(e) => {
            const width = e.nativeEvent.layout.width / state.routes.length;
            if (tabWidth === 0) highlightX.set(state.index * width);
            setTabWidth(width);
          }}
        >
          {tabWidth > 0 ? (
            <Animated.View
              pointerEvents="none"
              style={[styles.highlight, { width: tabWidth }, highlightStyle]}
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
                  color={focused ? colors.accent : colors.textSecondary}
                />
                <Text
                  style={[styles.label, focused && styles.labelActive]}
                  numberOfLines={1}
                  maxFontSizeMultiplier={1.15}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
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
      <Tabs.Screen name="envelopes" options={{ title: 'Envelopes', tabBarLabel: 'Envelope' }} />
      <Tabs.Screen name="activity" options={{ title: 'Activity', tabBarLabel: 'Activity' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarLabel: 'Profile' }} />
    </Tabs>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    dock: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
      alignItems: 'center',
      paddingHorizontal: spacing.xl,
    },
    capsule: {
      width: '100%',
      maxWidth: 372,
      height: layout.tabBarHeight,
      borderRadius: layout.tabBarHeight / 2,
      padding: INSET,
      backgroundColor: colors.glass,
      borderWidth: 1,
      borderColor: colors.glassBorder,
      // Not `elevation`: Android paints that under a translucent fill too.
      boxShadow: '0px 8px 24px rgba(11, 13, 23, 0.14)',
    },
    row: {
      flex: 1,
      flexDirection: 'row',
    },
    highlight: {
      position: 'absolute',
      left: 0,
      top: 0,
      bottom: 0,
      borderRadius: layout.tabBarHeight / 2 - INSET,
      backgroundColor: colors.glassSelected,
    },
    item: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 2,
    },
    itemPressed: {
      opacity: 0.55,
    },
    label: {
      fontFamily: fontFamily.medium,
      fontSize: 10.5,
      lineHeight: 13,
      color: colors.textSecondary,
    },
    labelActive: {
      fontFamily: fontFamily.semibold,
      color: colors.accent,
    },
  });
