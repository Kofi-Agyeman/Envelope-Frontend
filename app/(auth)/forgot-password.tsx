import React, { useCallback } from 'react';
import { useRouter } from 'expo-router';
import { FormHeader, FormScreen } from '@/components/FormScreen';
import { ResetRequestForm } from '@/components/ResetRequestForm';
import { TopBar } from '@/components/ui';

export default function ForgotPasswordScreen() {
  const router = useRouter();

  const handleSent = useCallback(
    (email: string) => {
      router.replace({ pathname: '/(auth)/reset-sent', params: { email } });
    },
    [router],
  );

  return (
    <FormScreen
      top={
        <TopBar
          onBack={() => (router.canGoBack() ? router.back() : router.replace('/(auth)/login'))}
        />
      }
    >
      <FormHeader
        icon="key"
        title="Forgot your password?"
        subtitle="Enter the email on your Envelope account and we'll send you a link to set a new one."
      />
      <ResetRequestForm onSent={handleSent} testID="forgot-password-email" />
    </FormScreen>
  );
}
