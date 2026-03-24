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
  role: string;
  skills: string[];
  bio: string;
  githubUrl?: string;
  avatarUrl?: string;
  createdAt: string;
}

export interface ProfilePayload {
  name: string;
  age: number;
  district: string;
  role: string;
  skills: string[];
  bio: string;
  githubUrl: string;
  avatarUrl: string;
}

export interface ProfileFilters {
  district: string;
  role: string;
  skills: string;
}

export interface ProfilesResponse {
  total: number;
  profiles: Profile[];
}

export interface LikeRecord {
  _id: string;
  userId: string;
  likedUserId: string;
  createdAt: string;
  profile?: Profile | null;
  isMatch?: boolean;
}

export interface LikeResponse {
  message: string;
  isMatch: boolean;
  like: LikeRecord;
}

export interface LikesResponse {
  likedUserIds: string[];
  likes: LikeRecord[];
}

export interface ApiMessage {
  message: string;
}
