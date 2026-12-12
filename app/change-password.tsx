import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, { FadeIn } from 'react-native-reanimated';
import { FormHeader, FormScreen } from '@/components/FormScreen';
import { PrimaryButton } from '@/components/PrimaryButton';
import { ResetRequestForm } from '@/components/ResetRequestForm';
import { TopBar } from '@/components/ui';
import type { Palette } from '@/constants/theme';
import { useThemedStyles } from '@/store/theme';
import { spacing } from '@/constants/layout';
import { fontFamily } from '@/constants/typography';
import { useAuth } from '@/store/auth';

export default function ChangePasswordScreen() {
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const { profile } = useAuth();
  const [sentTo, setSentTo] = useState<string | null>(null);

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)/profile'));

  return (
    <FormScreen
      top={<TopBar title="Password" onBack={goBack} />}
      footer={
        sentTo ? (
          <Animated.View entering={FadeIn.duration(260)}>
            <PrimaryButton label="Back to profile" onPress={goBack} />
          </Animated.View>
        ) : undefined
      }
    >
      {sentTo ? (
        <>
          <FormHeader
            icon="mail"
            iconTone="success"
            align="center"
            title="Check your email"
            style={styles.sentHeader}
            subtitle={
              <>
                We sent a reset link to <Text style={styles.email}>{sentTo}</Text>. Open it to
                choose a new password. You&apos;ll stay signed in on this device.
              </>
            }
          />
          <View style={styles.resend}>
            <PrimaryButton
              label="Send to a different email"
              variant="ghost"
              size="md"
              onPress={() => setSentTo(null)}
            />
          </View>
        </>
      ) : (
        <>
          <FormHeader
            icon="key"
            title="Change your password"
            subtitle="For your security, we'll email you a link to set a new password."
            style={styles.header}
          />
          <ResetRequestForm
            onSent={setSentTo}
            initialEmail={profile?.email ?? ''}
            testID="change-password-email"
          />
        </>
      )}
    </FormScreen>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    header: {
      marginTop: spacing.md,
    },
    sentHeader: {
      marginTop: spacing.huge,
    },
    email: {
      fontFamily: fontFamily.semibold,
      color: colors.text,
    },
    resend: {
      marginTop: spacing.xl,
    },
  });
