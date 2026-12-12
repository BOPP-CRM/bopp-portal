export type BroadcastState =
  | "draft"
  | "scheduled"
  | "pending"
  | "running"
  | "done"
  | "sent"
  | "completed"
  | "failed"
  | "cancelled";

export type BroadcastMessageType = "bubble" | "text" | "flex";

export type BroadcastVerifiedFilter = "any" | "yes" | "no";

export type BroadcastGenderFilter = "any" | "M" | "F" | "O" | string;

export type BroadcastBubble = {
  header_text?: string;
  accent_color?: string;
  hero_image_url?: string;
  title?: string;
  body?: string;
  cta_label?: string;
  cta_url?: string;
  alt_text?: string;
};

export type BroadcastFilters = {
  gender?: BroadcastGenderFilter;
  tier_ids?: number[];
  signup_from?: string | null;
  signup_to?: string | null;
  email_verified?: BroadcastVerifiedFilter;
  phone_verified?: BroadcastVerifiedFilter;
  age_min?: number | null;
  age_max?: number | null;
  birth_month?: number | null;
  last_active_from?: string | null;
  last_active_to?: string | null;
  inactive_days?: number | null;
  points_currency_id?: number | null;
  points_min?: number | null;
  points_max?: number | null;
  member_ids?: number[];
  member_id?: number;
};

export type BroadcastCouponReward = {
  type: "coupon";
  coupon_id: number;
};

export type BroadcastPointsReward = {
  type: "points";
  value: number;
  currency_id: number;
  note?: string;
};

export type BroadcastReward = BroadcastCouponReward | BroadcastPointsReward;

export type BroadcastPreviewSample = {
  id: number;
  display_name: string;
  gender?: string | false | null;
  birth_date?: string | false | null;
  /** ISO date or datetime used for birthday column when birthday_month filter is active. */
  birthday?: string | false | null;
  /** 1–12 month number when full birthday is unavailable. */
  birthday_month?: number | false | null;
  age?: number | false | null;
  tier?: string | false;
  tier_id?: number | false;
  phone_masked?: string | false;
  line_user_id?: string | false;
  /** ISO-8601 datetime, or null when unknown. */
  last_active?: string | null;
  /** Alternate key some payloads may use for last activity. */
  last_active_at?: string | null;
  /** Point balance for the selected currency filter. */
  point_balance?: number | null;
  /** Currency display name for the point balance column. */
  points_currency_name?: string | false | null;
  /** Member registration datetime. */
  registered_at?: string | false | null;
  phone_verified?: boolean | "yes" | "no" | string | null;
  email_verified?: boolean | "yes" | "no" | string | null;
};

export type BroadcastCouponPool = {
  available: number;
  sufficient: boolean;
};

export type BroadcastPreviewRequest = {
  filters?: BroadcastFilters;
  include_coupon?: boolean;
  coupon_id?: number;
  reward?: BroadcastReward;
};

export type DefaultRewardCta = {
  cta_label: string;
  cta_url: string;
  reward_type?: "coupon" | "points" | string;
};

export type DefaultRewardCtaMap = {
  coupon?: DefaultRewardCta | false | null;
  points?: DefaultRewardCta | false | null;
};

export type BroadcastPreviewResponse = {
  count: number;
  sample: BroadcastPreviewSample[];
  coupon_pool: BroadcastCouponPool | null;
  last_active_definition?: string;
  can_broadcast?: boolean;
  default_cta?: DefaultRewardCta | false | null;
  default_reward_cta?: DefaultRewardCtaMap;
  bubble?: BroadcastBubble | false | null;
};

export type BroadcastUploadImageResponse = {
  url: string;
};

export type CreateBroadcastRequest = {
  name: string;
  dry_run?: boolean;
  send_line?: boolean;
  message_type?: BroadcastMessageType;
  message_text?: string;
  bubble?: BroadcastBubble;
  filters?: BroadcastFilters;
  reward?: BroadcastReward | null;
  include_coupon?: boolean;
  coupon_id?: number;
  include_points?: boolean;
  point_value?: number;
  point_currency_id?: number;
  point_note?: string;
  /** ISO-8601 with offset, e.g. `2025-12-15T10:00:00+07:00` (first / only send time). */
  scheduled_at?: string | null;
  /** One or more ISO-8601 `+07:00` send times for queued schedules. */
  scheduled_times?: string[];
};

export type UpdateBroadcastRequest = {
  scheduled_at?: string | null;
  name?: string;
  dry_run?: boolean;
  send_line?: boolean;
};

export type BroadcastFilterSummary = {
  gender?: string;
  age_min?: number | false;
  age_max?: number | false;
  tier_ids?: number[];
  tiers?: { id: number; name: string }[];
  signup_from?: string | false;
  signup_to?: string | false;
  email_verified?: string;
  phone_verified?: string;
  birth_month?: number | false;
  last_active_from?: string | false;
  last_active_to?: string | false;
  inactive_days?: number | false;
  last_active_definition?: string;
  points_currency_id?: number | false;
  points_min?: number | false;
  points_max?: number | false;
  member_ids?: number[];
  require_line_user_id?: boolean;
};

export type BroadcastRewardSummary =
  | {
      type: "coupon";
      coupon: {
        id: number;
        name: string;
        value: number;
        currency: string | false;
        image: string | false;
      };
    }
  | {
      type: "points";
      points: {
        value: number;
        currency_id: number | false;
        currency: string | false;
        note: string | false;
      };
    }
  | false;

export type BroadcastCreatedBy = {
  id: number;
  name: string;
  email: string;
};

export type PortalBroadcast = {
  id: number;
  name: string;
  state: BroadcastState;
  source: string;
  dry_run: boolean;
  send_line?: boolean;
  message_type: BroadcastMessageType | string;
  message_text?: string | false;
  bubble?: BroadcastBubble | false;
  flex_payload?: string | false;
  attach_image_url?: string | false;
  include_coupon: boolean;
  include_points?: boolean;
  coupon?: { id: number; name: string } | false;
  reward?: BroadcastRewardSummary;
  filters?: BroadcastFilterSummary;
  total_recipients: number;
  processed: number;
  coupon_granted: number;
  points_granted?: number;
  line_sent: number;
  line_failed: number;
  preflight_error?: string | false;
  last_error?: string | false;
  started_at?: string | false;
  finished_at?: string | false;
  /** ISO-8601 scheduled send time (Bangkok offset when set from portal). */
  scheduled_at?: string | false | null;
  scheduled_times?: string[] | false | null;
  create_date: string;
  created_by?: BroadcastCreatedBy | false;
  recipients?: BroadcastRecipient[];
  recipients_total?: number;
};

export type BroadcastRecipient = {
  id: number;
  user_id?: number;
  display_name?: string;
  line_user_id?: string | false;
  coupon_status?: string;
  coupon_code?: string | false;
  point_status?: string;
  point_value?: number | false;
  line_status?: string;
  line_error?: string | false;
};

/** Counts by broadcast status from GET /portal/broadcasts. */
export type BroadcastStatusCounts = {
  all?: number;
  scheduled?: number;
  pending?: number;
  running?: number;
  sent?: number;
  done?: number;
  failed?: number;
  cancelled?: number;
};

export type BroadcastListResponse = {
  broadcasts: PortalBroadcast[];
  total: number;
  can_broadcast?: boolean;
  status_counts?: BroadcastStatusCounts;
};

export type BroadcastActiveResponse = {
  broadcast: PortalBroadcast | false;
  can_broadcast?: boolean;
};

export type BroadcastDetailResponse = {
  broadcast: PortalBroadcast;
};

/** Valid `status` query values for GET /portal/broadcasts. */
export type BroadcastListStatus =
  | "all"
  | "scheduled"
  | "pending"
  | "running"
  | "sent"
  | "done"
  | "failed"
  | "cancelled";

export type BroadcastListParams = {
  source?: string;
  limit?: number;
  offset?: number;
  /**
   * Filter by status. Allowed: scheduled, pending, running, sent, done,
   * failed, cancelled, all. Omit or use `all` for every status.
   */
  status?: BroadcastListStatus;
};

export type BroadcastDetailParams = {
  recipients?: boolean | 0 | 1;
  limit?: number;
  offset?: number;
};
