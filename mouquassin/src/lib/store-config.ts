export const FREE_DELIVERY_THRESHOLD = 0; // 0 = free delivery on every order
export const LOW_STOCK_THRESHOLD = 3;

// Social proof thresholds (hide hook below these values)
export const PROOF_MIN_VIEWS_24H = 20;
export const PROOF_MIN_LIFETIME_VIEWS = 20;
export const PROOF_MIN_SAVES = 5;
export const PROOF_MIN_SOLD_30D = 3;
export const REVIEW_MIN_COUNT = 3;

// Customer reviews thresholds and vocabulary
export const REVIEW_FULL_LAYOUT_MIN = 3;
export const REVIEW_RATING_LINK_MIN = 1;
export const FIT_MIN_RESPONSES = 3;
export const TAG_MIN_COUNT = 2;
export const REVIEWS_PAGE_SIZE = 6;
export const REVIEW_MAX_LIMIT = 12;
export const REVIEW_TAGS = ["comfort", "leather", "design", "delivery", "service"] as const;
export const REVIEW_FIT_VALUES = ["small", "true", "large"] as const;
export const REVIEW_MAX_PHOTOS = 3;

// Policy claim flags (confirmed by owner)
export const PAY_ON_DELIVERY = true;
export const RETURN_DAYS = 14;
export const WHATSAPP_CONFIRM_BEFORE_SHIP = true; // already used operationally
export const SHOW_DELIVERY_WINDOW = true; // "2-5 business days" (see locales)
export const SHOW_FREE_DELIVERY_CLAIM = true; // free delivery on every order

// Feature flags
export const SHOW_SIZE_HELPER = true; // foot-length chart confirmed by owner
export const SHOW_RECENTLY_VIEWED = true;

// Foot-length (cm) to EU size suggestion chart.
// OWNER MUST CONFIRM against atelier lasts before relying on this.
export const FOOT_LENGTH_TO_EU_SIZE: Array<{ cm: number; eu: number }> = [
  { cm: 24.0, eu: 38 },
  { cm: 24.7, eu: 39 },
  { cm: 25.3, eu: 40 },
  { cm: 26.0, eu: 41 },
  { cm: 26.7, eu: 42 },
  { cm: 27.3, eu: 43 },
  { cm: 28.0, eu: 44 },
  { cm: 28.7, eu: 45 },
];
