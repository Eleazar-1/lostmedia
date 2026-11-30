export interface CurrentUser {
  id: number;
  username: string;
  displayName: string;
  email: string;
  bio: string | null;
  avatarUrl: string | null;
  createdAt: string;
}

export interface PublicUser {
  id: number;
  username: string;
  displayName: string;
  bio: string | null;
  avatarUrl: string | null;
  createdAt: string;
  publishedCount: number;
  recoveredCount: number;
}

export interface RegisterPayload {
  username: string;
  displayName: string;
  email: string;
  password: string;
  confirmPassword: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface UpdateProfilePayload {
  displayName: string;
  username: string;
  bio: string | null;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}
