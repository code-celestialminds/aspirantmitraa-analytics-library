/** Safe payload limit with margin under the 64 KiB Beacon API cap. */
export const MAX_PAYLOAD_BYTES = 60 * 1024;

export const STORAGE_KEYS = {
  anonymousId: "am_analytics_anonymous_id",
  session: "am_analytics_session",
  attribution: "am_analytics_attribution",
  sessionAttribution: "am_analytics_session_attribution",
} as const;

/** Canonical high-signal product events for consistent reporting. */
export const ANALYTICS_EVENTS = {
  PAGE_VIEW: "PAGE_VIEW",
  SIGNUP_COMPLETED: "SIGNUP_COMPLETED",
  LOGIN_SUCCESS: "LOGIN_SUCCESS",
  FREE_MOCK_START: "FREE_MOCK_START",
  FREE_MOCK_SUBMIT: "FREE_MOCK_SUBMIT",
  EXAM_START: "EXAM_START",
  EXAM_SUBMIT: "EXAM_SUBMIT",
  PREDICTOR_SUBMIT: "PREDICTOR_SUBMIT",
  PYQ_PRACTICE: "PYQ_PRACTICE",
  TEST_SERIES_VIEW: "TEST_SERIES_VIEW",
  PURCHASE_INITIATED: "PURCHASE_INITIATED",
  PURCHASE_SUCCESS: "PURCHASE_SUCCESS",
  CTA_CLICK: "CTA_CLICK",
} as const;

/** Default session inactivity timeout: 30 minutes. */
export const DEFAULT_SESSION_TIMEOUT_MS = 30 * 60 * 1000;

export const ID_PREFIX = {
  anonymous: "anon_",
  session: "sess_",
} as const;

export const SENSITIVE_PROPERTY_KEYS = new Set([
  "password",
  "passwd",
  "pwd",
  "secret",
  "token",
  "access_token",
  "accessToken",
  "refresh_token",
  "refreshToken",
  "authorization",
  "auth",
  "api_key",
  "apiKey",
  "apikey",
  "email",
  "phone",
  "mobile",
  "otp",
  "ssn",
  "credit_card",
  "creditCard",
  "card_number",
  "cardNumber",
  "cvv",
]);

export const PROPERTY_LIMITS = {
  maxDepth: 3,
  maxKeys: 50,
  maxStringLength: 2048,
  maxArrayLength: 50,
} as const;
