import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IconButton } from '@/components/ui';
import { layout, radius, spacing } from '@/constants/layout';
import { type } from '@/constants/typography';
import type { Palette } from '@/constants/theme';
import { useThemedStyles, useTheme } from '@/store/theme';

type Props = {
  visible: boolean;
  onClose: () => void;
  /** Runs once the close animation has finished and the sheet is gone. */
  onClosed?: () => void;
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
  /** Blocks dismissal while something is in flight. */
  dismissible?: boolean;
};

const OPEN_MS = 280;
const CLOSE_MS = 200;

/**
 * Bottom sheet for short, focused tasks (reviewing a send, linking a number).
 * It slides up over a dimmed backdrop and animates out before unmounting, so
 * closing feels as deliberate as opening. On wide screens it becomes a
 * centred, width-capped panel.
 */
export function Sheet({
  visible,
  onClose,
  onClosed,
  title,
  subtitle,
  children,
  dismissible = true,
}: Props) {
  const { shadows } = useTheme();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const [mounted, setMounted] = useState(visible);
  const progress = useSharedValue(0);
  const panelHeight = useSharedValue(520);
  const onClosedRef = useRef(onClosed);
  const wasVisible = useRef(visible);

  // Mount as soon as the sheet is asked to open; unmounting waits for the
  // close animation below.
  if (visible && !mounted) setMounted(true);

  useEffect(() => {
    onClosedRef.current = onClosed;
  }, [onClosed]);

  const finishClose = useCallback(() => {
    setMounted(false);
    onClosedRef.current?.();
  }, []);

  useEffect(() => {
    const opening = visible;
    const closing = !visible && wasVisible.current;
    wasVisible.current = visible;
    if (opening) {
      progress.value = withTiming(1, {
        duration: OPEN_MS,
        easing: Easing.out(Easing.cubic),
      });
    } else if (closing) {
      progress.value = withTiming(
        0,
        { duration: CLOSE_MS, easing: Easing.in(Easing.cubic) },
        (finished) => {
          if (finished) runOnJS(finishClose)();
        },
      );
    }
  }, [visible, progress, finishClose]);

  const backdropStyle = useAnimatedStyle(() => ({ opacity: progress.value }));
  const panelStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - progress.value) * (panelHeight.value + 40) }],
  }));

  const requestClose = () => {
    if (dismissible) onClose();
  };

  return (
    <Modal
      visible={mounted}
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={requestClose}
    >
      <KeyboardAvoidingView
        style={styles.root}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, backdropStyle]}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={requestClose}
            accessibilityRole="button"
            accessibilityLabel="Close"
          />
        </Animated.View>

        <Animated.View
          style={[
            styles.panel,
            shadows.raised,
            { paddingBottom: Math.max(insets.bottom, spacing.lg) + spacing.sm },
            panelStyle,
          ]}
          onLayout={(e) => {
            panelHeight.value = e.nativeEvent.layout.height;
          }}
          accessibilityViewIsModal
        >
          <View style={styles.grabber} />
          {title ? (
            <View style={styles.header}>
              <View style={styles.headerText}>
                <Text style={styles.title} accessibilityRole="header">
                  {title}
                </Text>
                {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
              </View>
              {dismissible ? (
                <IconButton
                  icon="close"
                  size={34}
                  variant="plain"
                  onPress={onClose}
                  accessibilityLabel="Close"
                />
              ) : null}
            </View>
          ) : null}
          {children}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    root: {
      flex: 1,
      justifyContent: 'flex-end',
    },
    backdrop: {
      backgroundColor: colors.overlay,
    },
    panel: {
      width: '100%',
      maxWidth: layout.maxContentWidth,
      alignSelf: 'center',
      backgroundColor: colors.surfaceElevated,
      borderTopLeftRadius: radius.xxl,
      borderTopRightRadius: radius.xxl,
      paddingHorizontal: layout.screenPadding,
      paddingTop: spacing.sm,
    },
    grabber: {
      alignSelf: 'center',
      width: 36,
      height: 4,
      borderRadius: 2,
      backgroundColor: colors.borderStrong,
      marginBottom: spacing.md,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: spacing.md,
      marginBottom: spacing.lg,
    },
    headerText: {
      flex: 1,
      gap: 2,
    },
    title: {
      ...type.headline,
      color: colors.text,
    },
    subtitle: {
      ...type.callout,
      color: colors.textSecondary,
    },
  });

export default Sheet;
