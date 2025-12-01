// User roles
export enum UserRole {
  ADMIN = 'admin',
  EDITOR = 'editor',
  VIEWER = 'viewer'
}

// User types
export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

// Note types
export interface Note {
  id: string;
  title: string;
  content: string;
  owner_id: string;
  share_token: string | null;
  is_public: boolean;
  created_at: string;
  updated_at: string;
}

// Collaborator access levels
export enum CollaboratorAccess {
  EDITOR = 'editor',
  VIEWER = 'viewer'
}

// Collaborator types
export interface Collaborator {
  id: string;
  note_id: string;
  user_id: string;
  access_level: CollaboratorAccess;
  created_at: string;
  user_name: string;
  user_email: string;
}

// Note with details
export interface NoteWithDetails extends Note {
  owner_name: string;
  owner_email: string;
  user_access?: string;
  collaborators: Collaborator[];
}

// Activity action types
export enum ActivityAction {
  CREATED_NOTE = 'created_note',
  EDITED_NOTE = 'edited_note',
  DELETED_NOTE = 'deleted_note',
  ADDED_COLLABORATOR = 'added_collaborator',
  REMOVED_COLLABORATOR = 'removed_collaborator',
  VIEWED_NOTE = 'viewed_note',
  GENERATED_SHARE_LINK = 'generated_share_link'
}

// Activity log types
export interface ActivityLog {
  id: string;
  user_id: string;
  action: ActivityAction;
  note_id: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
  user_name: string;
  user_email: string;
  note_title?: string;
}

// API response types
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

// Paginated response
export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// Auth types
export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  name: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}

// Share link response
export interface ShareLinkResponse {
  shareToken: string;
  shareUrl: string;
}

// Online user in socket
export interface OnlineUser {
  id: string;
  name: string;
  email: string;
  socketId: string;
}

// Socket events
export enum SocketEvents {
  JOIN_NOTE = 'join_note',
  LEAVE_NOTE = 'leave_note',
  NOTE_UPDATE = 'note_update',
  TITLE_UPDATE = 'title_update',
  USER_JOINED = 'user_joined',
  USER_LEFT = 'user_left',
  TYPING_START = 'typing_start',
  TYPING_STOP = 'typing_stop',
  CURSOR_MOVE = 'cursor_move',
  NOTE_DELETED = 'note_deleted',
  COLLABORATOR_ADDED = 'collaborator_added',
  COLLABORATOR_REMOVED = 'collaborator_removed',
  ONLINE_USERS = 'online_users',
  ERROR = 'error'
}

// Note update payload
export interface NoteUpdatePayload {
  content: string;
  userId: string;
  timestamp: string;
}

// Title update payload
export interface TitleUpdatePayload {
  title: string;
  userId: string;
  timestamp: string;
}

// Typing indicator payload
export interface TypingPayload {
  userId: string;
  email?: string;
}
