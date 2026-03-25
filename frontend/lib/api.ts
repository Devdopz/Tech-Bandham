import type {
  AuthResponse,
  ChatListResponse,
  ChatMessagesResponse,
  ChatMessage,
  LikeResponse,
  LikesResponse,
  LoginPayload,
  NotificationsResponse,
  Profile,
  ProfileFilters,
  ProfilePhotoUploadResponse,
  ProfilePayload,
  ProfilesResponse,
  SignupPayload,
} from "@/types";

type QueryPrimitive = string | number | boolean;
type QueryValue = QueryPrimitive | QueryPrimitive[] | null | undefined;
type QueryParams = Record<string, QueryValue>;

interface ApiRequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  query?: QueryParams;
  token?: string;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000";

export class ApiError extends Error {
  status: number;
  data?: unknown;

  constructor(message: string, status: number, data?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

const buildUrl = (path: string, query?: QueryParams) => {
  const url = new URL(path, API_BASE_URL);

  if (query) {
    Object.entries(query).forEach(([key, value]) => {
      if (Array.isArray(value)) {
        value
          .filter((entry) => entry !== undefined && entry !== null && entry !== "")
          .forEach((entry) => {
            url.searchParams.append(key, String(entry));
          });
        return;
      }

      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, String(value));
      }
    });
  }

  return url.toString();
};

const parseBody = async (response: Response) => {
  const text = await response.text();
  if (!text) {
    return null;
  }

  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
};

export const apiRequest = async <T>(path: string, options: ApiRequestOptions = {}): Promise<T> => {
  const { body, headers, query, token, ...init } = options;
  const requestHeaders = new Headers(headers);

  if (token) {
    requestHeaders.set("Authorization", `Bearer ${token}`);
  }

  let requestBody: BodyInit | undefined;
  if (
    body instanceof FormData ||
    typeof body === "string" ||
    body instanceof URLSearchParams ||
    body instanceof Blob
  ) {
    requestBody = body;
  } else if (body) {
    requestHeaders.set("Content-Type", "application/json");
    requestBody = JSON.stringify(body);
  }

  const response = await fetch(buildUrl(path, query), {
    ...init,
    headers: requestHeaders,
    body: requestBody,
  });

  const data = await parseBody(response);

  if (!response.ok) {
    const message =
      typeof data === "object" && data && "message" in data
        ? String(data.message)
        : "Something went wrong while contacting the server";

    throw new ApiError(message, response.status, data);
  }

  return data as T;
};

export const authApi = {
  login: (payload: LoginPayload) =>
    apiRequest<AuthResponse>("/api/auth/login", {
      method: "POST",
      body: payload,
    }),
  signup: (payload: SignupPayload) =>
    apiRequest<AuthResponse>("/api/auth/signup", {
      method: "POST",
      body: payload,
    }),
};

export const profilesApi = {
  getAll: (filters: Partial<ProfileFilters> & { userId?: string }, token?: string) =>
    apiRequest<ProfilesResponse>("/api/profiles", {
      method: "GET",
      query: filters,
      token,
    }),
  getById: (id: string) =>
    apiRequest<Profile>(`/api/profiles/${id}`, {
      method: "GET",
    }),
  uploadPhoto: (file: File, token: string) => {
    const formData = new FormData();
    formData.append("photo", file);

    return apiRequest<ProfilePhotoUploadResponse>("/api/profiles/photo", {
      method: "POST",
      body: formData,
      token,
    });
  },
  upsert: (payload: ProfilePayload, token: string) =>
    apiRequest<Profile>("/api/profiles", {
      method: "POST",
      body: payload,
      token,
    }),
  update: (payload: ProfilePayload, token: string) =>
    apiRequest<Profile>("/api/profiles", {
      method: "PUT",
      body: payload,
      token,
    }),
};

export const likesApi = {
  create: (likedUserId: string, token: string) =>
    apiRequest<LikeResponse>("/api/likes", {
      method: "POST",
      body: { likedUserId },
      token,
    }),
  mine: (token: string) =>
    apiRequest<LikesResponse>("/api/likes/mine", {
      method: "GET",
      token,
    }),
  respond: (interestId: string, action: "accept" | "reject", token: string) =>
    apiRequest<LikeResponse>(`/api/likes/${interestId}`, {
      method: "PATCH",
      body: { action },
      token,
    }),
};

export const notificationsApi = {
  list: (token: string) =>
    apiRequest<NotificationsResponse>("/api/notifications", {
      method: "GET",
      token,
    }),
  markAllRead: (token: string) =>
    apiRequest<{ message: string }>("/api/notifications/read-all", {
      method: "PATCH",
      token,
    }),
  markRead: (notificationId: string, token: string) =>
    apiRequest<{ message: string }>(`/api/notifications/${notificationId}/read`, {
      method: "PATCH",
      token,
    }),
};

export const chatsApi = {
  list: (token: string) =>
    apiRequest<ChatListResponse>("/api/chats", {
      method: "GET",
      token,
    }),
  getMessages: (conversationId: string, token: string) =>
    apiRequest<ChatMessagesResponse>(`/api/chats/${conversationId}/messages`, {
      method: "GET",
      token,
    }),
  sendMessage: (conversationId: string, content: string, token: string) =>
    apiRequest<{ message: ChatMessage }>(`/api/chats/${conversationId}/messages`, {
      method: "POST",
      body: { content },
      token,
    }),
};
