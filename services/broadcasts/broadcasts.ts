import apiClient from "@/services/api-client";
import type {
  BroadcastActiveResponse,
  BroadcastDetailParams,
  BroadcastDetailResponse,
  BroadcastListParams,
  BroadcastListResponse,
  BroadcastPreviewRequest,
  BroadcastPreviewResponse,
  BroadcastUploadImageResponse,
  CreateBroadcastRequest,
  PortalBroadcast,
  UpdateBroadcastRequest,
} from "./types";

const mutationConfig = { skipErrorAlert: true };

export const previewBroadcast = async (payload: BroadcastPreviewRequest) => {
  const res = await apiClient.client.post<BroadcastPreviewResponse>(
    "/portal/broadcasts/preview",
    payload,
    mutationConfig,
  );
  return res.data;
};

export const createBroadcast = async (payload: CreateBroadcastRequest) => {
  const res = await apiClient.client.post<BroadcastDetailResponse>(
    "/portal/broadcasts",
    payload,
    mutationConfig,
  );
  return res.data.broadcast;
};

export const getBroadcasts = async (params: BroadcastListParams = {}) => {
  const status =
    params.status && params.status !== "all" ? params.status : undefined;
  const res = await apiClient.client.get<BroadcastListResponse>(
    "/portal/broadcasts",
    {
      params: {
        source: params.source,
        limit: params.limit ?? 20,
        offset: params.offset ?? 0,
        ...(status ? { status } : {}),
      },
    },
  );
  return {
    broadcasts: res.data.broadcasts ?? [],
    total: res.data.total ?? 0,
    can_broadcast: res.data.can_broadcast,
    status_counts: res.data.status_counts,
  };
};

export const getActiveBroadcast = async () => {
  const res = await apiClient.client.get<BroadcastActiveResponse>(
    "/portal/broadcasts/active",
    mutationConfig,
  );
  return res.data.broadcast === false ? null : (res.data.broadcast ?? null);
};

export const getBroadcast = async (
  id: number,
  params: BroadcastDetailParams = {},
) => {
  const res = await apiClient.client.get<BroadcastDetailResponse>(
    `/portal/broadcasts/${id}`,
    {
      params: {
        recipients: params.recipients === false || params.recipients === 0 ? 0 : 1,
        limit: params.limit ?? 50,
        offset: params.offset ?? 0,
      },
    },
  );
  return res.data.broadcast;
};

export const cancelBroadcast = async (id: number) => {
  const res = await apiClient.client.post<BroadcastDetailResponse>(
    `/portal/broadcasts/${id}/cancel`,
    {},
    mutationConfig,
  );
  return res.data.broadcast;
};

export const updateBroadcast = async (
  id: number,
  payload: UpdateBroadcastRequest,
) => {
  const res = await apiClient.client.patch<BroadcastDetailResponse>(
    `/portal/broadcasts/${id}`,
    payload,
    mutationConfig,
  );
  return res.data.broadcast;
};

/** Upload a hero image for Broadcast Flex bubbles. Accepts a data-URI or raw base64. */
export const uploadBroadcastImage = async (imageBase64: string) => {
  const res = await apiClient.client.post<BroadcastUploadImageResponse>(
    "/portal/broadcasts/upload-image",
    { image_base64: imageBase64 },
    mutationConfig,
  );
  return res.data.url;
};

export type { PortalBroadcast };
export type {
  BroadcastActiveResponse,
  BroadcastBubble,
  BroadcastCouponPool,
  BroadcastDetailParams,
  BroadcastFilters,
  BroadcastListParams,
  BroadcastListStatus,
  BroadcastMessageType,
  BroadcastPreviewRequest,
  BroadcastPreviewResponse,
  BroadcastPreviewSample,
  BroadcastRecipient,
  BroadcastReward,
  BroadcastState,
  BroadcastStatusCounts,
  CreateBroadcastRequest,
  PortalBroadcast as Broadcast,
} from "./types";
