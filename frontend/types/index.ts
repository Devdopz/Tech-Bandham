export interface AuthUser {
  id: string;
  email: string;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface SignupPayload {
  email: string;
  password: string;
}

export interface Profile {
  _id: string;
  userId: string;
  name: string;
  age: number;
  district: string;
  gender: string;
  role: string;
  skills: string[];
  interestedIn: string[];
  bio: string;
  githubUrl?: string;
  avatarUrl?: string;
  compatibilityScore?: number;
  createdAt: string;
}

export interface ProfilePayload {
  name: string;
  age: number;
  district: string;
  gender: string;
  role: string;
  skills: string[];
  bio: string;
  githubUrl: string;
  avatarUrl: string;
}

export interface ProfilePhotoUploadResponse {
  avatarUrl: string;
}

export interface ProfileFilters {
  district: string;
  role: string;
  skills: string[];
  minAge: number;
  maxAge: number;
}

export interface ProfilesResponse {
  total: number;
  profiles: Profile[];
}

export type InterestStatus = "pending" | "accepted" | "rejected";

export interface LikeRecord {
  _id: string;
  conversationId?: string | null;
  counterpartUserId?: string;
  direction?: "incoming" | "outgoing";
  updatedAt?: string;
  userId: string;
  likedUserId: string;
  createdAt: string;
  respondedAt?: string | null;
  status: InterestStatus;
  profile?: Profile | null;
  isMatch?: boolean;
}

export interface LikeResponse {
  message: string;
  isMatch: boolean;
  like: LikeRecord;
}

export interface LikesResponse {
  incoming: LikeRecord[];
  incomingUserIds: string[];
  likedUserIds: string[];
  likes: LikeRecord[];
  matchedUserIds: string[];
  matches: LikeRecord[];
  outgoing: LikeRecord[];
  pendingIncomingCount: number;
  pendingOutgoingCount: number;
}

export interface NotificationItem {
  _id: string;
  actorUserId: string;
  conversationId?: string | null;
  createdAt: string;
  interestId?: string | null;
  message: string;
  profile?: Profile | null;
  readAt?: string | null;
  title: string;
  type: "interest_received" | "interest_accepted" | "interest_rejected" | "new_message";
  userId: string;
}

export interface NotificationsResponse {
  notifications: NotificationItem[];
  unreadCount: number;
}

export interface ConversationSummary {
  _id: string;
  counterpartUserId: string | null;
  createdAt: string;
  interestId: string;
  lastMessageAt?: string | null;
  lastMessageText: string;
  participantIds: string[];
  profile?: Profile | null;
  unreadCount: number;
}

export interface ChatMessage {
  _id: string;
  content: string;
  conversationId: string;
  createdAt: string;
  readAt?: string | null;
  recipientUserId: string;
  senderUserId: string;
}

export interface ChatListResponse {
  conversations: ConversationSummary[];
  unreadCount: number;
}

export interface ChatMessagesResponse {
  conversation: ConversationSummary;
  messages: ChatMessage[];
}

export interface ApiMessage {
  message: string;
}
