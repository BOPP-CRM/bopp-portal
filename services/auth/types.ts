import type { PortalRole } from "@/services/team/types";

export type { PortalRole } from "@/services/team/types";

export type PortalMeUser = {
  name: string;
  email: string;
  role: PortalRole;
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

export type PortalMePartner = {
  name: string;
  slug: string;
  logo_url: string | null;
  manual_receipt_require_image?: boolean;
  warranty_enabled?: boolean;
  /** Source of truth for Broadcast readiness (token present). Never gate on line_messaging_enabled. */
  can_broadcast?: boolean;
  has_line_channel_access_token?: boolean;
  /** Informational only — do NOT use to block Broadcast UI or sends. */
  line_messaging_enabled?: boolean;
  default_reward_cta?: DefaultRewardCtaMap;
};

export type PortalMeResponse = {
  user: PortalMeUser;
  partner: PortalMePartner;
};

export type UpdateMeRequest = {
  name?: string;
  email?: string;
  current_password?: string;
  password?: string;
};

export type PortalLoginRequest = {
  domain: string;
  email: string;
  password: string;
};

export type PortalLoginResponse = {
  token: string;
  expires_at: string;
  user: PortalMeUser;
  partner: PortalMePartner;
};

export type ApiKeyStatus = {
  has_api_key: boolean;
  enabled: boolean;
};

export type ApiKeyStatusResponse = {
  api_key: ApiKeyStatus;
};

export type ApiKeyWithSecret = ApiKeyStatus & {
  key?: string;
};

export type ApiKeyMutationResponse = {
  api_key: ApiKeyWithSecret;
  message?: string;
};

export type ApiKeyUsage = {
  month: string;
  limit: number | null;
  used: number;
  remaining: number | null;
  unlimited: boolean;
};

export type ApiKeyUsageResponse = {
  usage: ApiKeyUsage;
  history: ApiKeyUsage[];
  partner: {
    id: number;
    name: string;
    slug: string;
  };
};

export type {
  AcceptInviteRequest,
  PublicInvite,
  PublicInviteResponse,
} from "@/services/team/types";
