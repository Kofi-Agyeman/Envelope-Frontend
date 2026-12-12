import React, { useCallback, useState } from 'react';
import { Field } from '@/components/Field';
import { FormBody } from '@/components/FormScreen';
import { PrimaryButton } from '@/components/PrimaryButton';
import { InlineAlert } from '@/components/ui';
import { haptics } from '@/utils/haptics';
import { useAuth } from '@/store/auth';

/** Lenient address-shape check: local part, `@`, and a dot-separated domain. */
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Email field and submit button that request a password-reset link. Shared by
 * the signed-out "Forgot password" screen and the signed-in "Change password"
 * screen, which differ only in their copy and in what happens afterwards.
 */
export function ResetRequestForm({
  onSent,
  initialEmail = '',
  testID,
}: {
  onSent: (email: string) => void;
  initialEmail?: string;
  testID?: string;
}) {
  const { forgotPassword } = useAuth();
  const [email, setEmail] = useState(initialEmail);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const emailValid = EMAIL_REGEX.test(email.trim());
  const fieldError =
    email.length === 0
      ? submitted
        ? 'Enter the email on your account.'
        : null
      : !emailValid && submitted
        ? 'Enter a valid email address.'
        : null;

  const handleSubmit = useCallback(async () => {
    if (loading) return;
    setSubmitted(true);
    if (!emailValid) {
      haptics.error();
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const trimmed = email.trim();
      await forgotPassword({ email: trimmed });
      haptics.success();
      onSent(trimmed);
    } catch (e) {
      haptics.error();
      setError(
        e instanceof Error ? e.message : "We couldn't send the reset link. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, [email, emailValid, forgotPassword, loading, onSent]);

  return (
    <FormBody>
      <Field
        label="Email"
        value={email}
        onChangeText={setEmail}
        placeholder="you@example.com"
        keyboardType="email-address"
        autoComplete="email"
        autoCapitalize="none"
        returnKeyType="send"
        onSubmitEditing={handleSubmit}
        error={fieldError}
        testID={testID}
      />

      {error ? <InlineAlert tone="error" message={error} /> : null}

      <PrimaryButton
        label="Send reset link"
        onPress={handleSubmit}
        loading={loading}
        loadingLabel="Sending…"
        accessibilityHint="Sends a password reset link to your email"
      />
    </FormBody>
  );
}

export default ResetRequestForm;
