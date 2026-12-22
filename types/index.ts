export type EnvelopeStatus =
  | 'waiting'
  | 'claimed'
  | 'processing'
  | 'completed'
  | 'expired'
  | 'failed';

export type Envelope = {
  id: string;
  code: string;
  amount: number;
  currency: string;
  status: EnvelopeStatus;
  shareUrl: string;
  recipientPhone?: string | null;
  recipientName?: string | null;
  createdAt: string;
  claimedAt?: string | null;
  completedAt?: string | null;
  /** The telco network the envelope was created with (e.g. MTN, Telecel, AT). */
  telco?: TelcoSupport | null;
  /**
   * The moment the claim link stops working, as decided by the backend
   * (`expiry_at` from GET /utilities/envelopes). `null` means the server has not
   * published an expiry yet -- the app never invents one, because a guessed
   * window would either hide a valid link or resurrect a dead one.
   */
  expiresAt: string | null;
};

export type Balance = {
  available: number;
  currency: string;
  walletLabel: string;
  maskedPhone: string;
};

export type TelcoSupport = 'MTN' | 'Telecel' | 'AT';

export type TelcoTheme = {
  primary: string;
  onPrimary: string;
  primaryDark: string;
  primaryMuted: string;
  primaryFaint: string;
  accent: string;
  name: string;
  shortName: string;
};

export const TELCO_THEMES: Record<TelcoSupport, TelcoTheme> = {
  MTN: {
    primary: '#FFCB05',
    onPrimary: '#14161B',
    primaryDark: '#E5B500',
    primaryMuted: 'rgba(255, 203, 5, 0.18)',
    primaryFaint: 'rgba(255, 203, 5, 0.09)',
    accent: '#8A6A00',
    name: 'MTN Mobile Money',
    shortName: 'MTN',
  },
  Telecel: {
    primary: '#E60012',
    onPrimary: '#FFFFFF',
    primaryDark: '#CC0011',
    primaryMuted: 'rgba(230, 0, 18, 0.18)',
    primaryFaint: 'rgba(230, 0, 18, 0.09)',
    accent: '#E60012',
    name: 'Telecel Cash',
    shortName: 'Telecel',
  },
  AT: {
    primary: '#00A651',
    onPrimary: '#FFFFFF',
    primaryDark: '#009448',
    primaryMuted: 'rgba(0, 166, 81, 0.18)',
    primaryFaint: 'rgba(0, 166, 81, 0.09)',
    accent: '#00A651',
    name: 'AirtelTigo Money',
    shortName: 'AT',
  },
} as const;

export type Profile = {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  initials: string;
  /** `is_verified` from the backend; false until the backend says otherwise. */
  isVerified: boolean;
  /** Phone numbers per telco (new schema) */
  mtnPhone?: string | null;
  telecelPhone?: string | null;
  atPhone?: string | null;
  /** Currently selected telco for theming and operations */
  selectedTelco?: TelcoSupport;
};

/**
 * The signed-in user's record, straight from `GET /api/users/me`.
 *
 * Everything this endpoint returns is carried here verbatim, with only the
 * snake_case wire names normalised. `email` stays nullable because the backend
 * allows an account with no email at all.
 */
export type Account = {
  id: string;
  fullName: string;
  /** Primary phone number (backward compat) */
  phone: string;
  email: string | null;
  isVerified: boolean;
  /** Derived from `fullName` for display only; not part of the response. */
  initials: string;
  /** Phone numbers per telco (new schema) */
  mtnPhone?: string | null;
  telecelPhone?: string | null;
  atPhone?: string | null;
  /** Currently selected telco for theming and operations */
  selectedTelco?: TelcoSupport | null;
};

export type ActivityEventType =
  | 'envelope_created'
  | 'envelope_claimed'
  | 'payment_processing'
  | 'payment_completed'
  | 'envelope_expired'
  | 'payment_failed';

export type ActivityEvent = {
  id: string;
  type: ActivityEventType;
  title: string;
  subtitle: string;
  amount: number | null;
  envelopeId: string | null;
  createdAt: string;
};

export type AuthTokens = {
  accessToken: string;
  refreshToken?: string | null;
  tokenType: string;
};

/**
 * Wire shapes for the FastAPI auth endpoints. These are snake_case and stay
 * separate from the camelCase app models above, so a backend rename surfaces
 * as a type error at the boundary instead of drifting through the UI.
 */

/** `POST /api/auth/register` -> RegisterRequest */
export type RegisterRequestBody = {
  full_name: string;
  phone_number: string;
  /** Ghana Card PIN, e.g. GHA-123456789-0. Required by the backend. */
  ghanacard_id: string;
  /**
   * The schema says `EmailStr | None`, but the `users.email` column is NOT
   * NULL, so an account without one fails on the server. Always sent.
   */
  email: string;
  password: string;
};

/** `POST /api/auth/login` -> LoginRequest */
export type LoginRequestBody = {
  phone_number: string;
  password: string;
};

/** Returned by login, register and refresh. */
export type TokenPairResponse = {
  access_token: string;
  refresh_token: string;
  token_type: string;
};

/**
 * `POST /api/auth/register` returns only a confirmation and the new user id --
 * no tokens. The app signs in immediately afterwards to obtain a pair.
 */
export type RegisterResponse = {
  message: string;
  user_id: string;
};

/** `GET /api/users/me`; the deployed API uses telco names as phone-field keys. */
export type MeResponse = {
  id: string;
  full_name: string;
  phone_number?: string | null;
  email?: string | null;
  is_verified?: boolean;
  mtn_phone_number?: string | null;
  telecel_phone_number?: string | null;
  at_phone_number?: string | null;
  selected_telco?: TelcoSupport | null;
  MTN?: string | null;
  Telecel?: string | null;
  AT?: string | null;
};

/**
 * `POST /api/payments/send` -> SendMoneyRequest.
 *
 * The amount is a Decimal with `gt=0, max_digits=12, decimal_places=2`. The
 * backend accepts a JSON number or a numeric string, but a float can carry
 * binary rounding (0.1 + 0.2), so the wire value is sent as a string.
 */
export type SendMoneyRequestBody = {
  amount: string;
  telco: TelcoSupport;
};

/** `POST /api/payments/send` -> TransactionResponse. */
export type TransactionResponse = {
  transaction_id: string;
  /** Free-form string on the backend; normalised by `mapStatus`. */
  status: string;
  /** Serialised Decimal -- arrives as a JSON string. */
  amount: string | number;
  currency: string;
  /** The claim link the recipient opens. */
  link: string;
};

/**
 * `GET /api/utilities/envelopes` ("Get Envelope History"), newest first.
 *
 * `envelope_code` is the **full** link token, not a short code, so the
 * 6-character code shown in the UI is derived from it by the frontend.
 *
 * `amount` arrives as a JSON number here (Decimal is coerced), unlike
 * `/payments/send` where it is serialised as a string.
 */
export type EnvelopeHistoryItem = {
  envelope_code: string;
  created_at: string;
  expiry_at: string | null;
  transaction_state: string;
  amount: number | string;
  shareUrl: string;
  /** The telco network the envelope was created with. */
  telco?: TelcoSupport | null;
};

export type LoginPayload = {
  phone: string;
  password: string;
};

export type RegisterPayload = {
  fullName: string;
  phone: string;
  email: string;
  /** Full Ghana Card PIN, e.g. GHA-123456789-0. */
  ghanaCard: string;
  password: string;
  confirmPassword: string;
};

/** `POST /api/auth/ForgotPassword` */
export type ForgotPasswordPayload = {
  email: string;
};

export type ForgotPasswordRequestBody = {
  email: string;
};

export type ForgotPasswordResponse = {
  message: string;
};

/** `POST /api/auth/add_num` */
export type AddNumPayload = {
  phone_number: string;
  telco_support: TelcoSupport;
};

export type AddNumRequestBody = {
  phone_number: string;
  telco_support: TelcoSupport;
};

export type AddNumResponse = {
  message: string;
  phone_number: string;
  telco_support: TelcoSupport;
};

export type CreateEnvelopePayload = {
  amount: number;
  telco: TelcoSupport;
  currency?: string;
};

export type UserPreferences = {
  hideBalance: boolean;
  biometricsEnabled: boolean;
  pushNotifications: boolean;
  hapticFeedback: boolean;
  hasSeenOnboarding: boolean;
};
