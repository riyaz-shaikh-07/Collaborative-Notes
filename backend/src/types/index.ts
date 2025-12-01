import { Request } from "express";

/**
 * User roles for role-based access control
 */
export enum UserRole {
  ADMIN = "admin",
  EDITOR = "editor",
  VIEWER = "viewer",
}

/**
 * User entity interface
 */
export interface User {
  id: string;
  email: string;
  password: string;
  name: string;
  role: UserRole;
  created_at: Date;
  updated_at: Date;
}

/**
 * User without password for API responses
 */
export type SafeUser = Omit<User, "password">;

/**
 * Note entity interface
 */
export interface Note {
  id: string;
  title: string;
  content: string;
  owner_id: string;
  share_token: string | null;
  is_public: boolean;
  created_at: Date;
  updated_at: Date;
}

/**
 * Collaborator access levels
 */
export enum CollaboratorAccess {
  EDITOR = "editor",
  VIEWER = "viewer",
}

/**
 * Collaborator entity interface
 */
export interface Collaborator {
  id: string;
  note_id: string;
  user_id: string;
  access_level: CollaboratorAccess;
  created_at: Date;
}

/**
 * Collaborator with user details
 */
export interface CollaboratorWithUser extends Collaborator {
  user_name: string;
  user_email: string;
}

/**
 * Activity action types for logging
 */
export enum ActivityAction {
  CREATED_NOTE = "created_note",
  EDITED_NOTE = "edited_note",
  DELETED_NOTE = "deleted_note",
  ADDED_COLLABORATOR = "added_collaborator",
  REMOVED_COLLABORATOR = "removed_collaborator",
  VIEWED_NOTE = "viewed_note",
  GENERATED_SHARE_LINK = "generated_share_link",
}

/**
 * Activity log entity interface
 */
export interface ActivityLog {
  id: string;
  user_id: string;
  action: ActivityAction;
  note_id: string | null;
  metadata: Record<string, unknown> | null;
  created_at: Date;
}

/**
 * Activity log with user and note details
 */
export interface ActivityLogWithDetails extends ActivityLog {
  user_name: string;
  user_email: string;
  note_title?: string;
}

/**
 * JWT payload structure
 */
export interface JWTPayload {
  userId: string;
  email: string;
  role: UserRole;
}

/**
 * Extended Express Request with authenticated user
 */
export interface AuthRequest extends Request {
  user?: JWTPayload;
}

/**
 * Standard API response structure
 */
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

/**
 * Paginated response structure
 */
export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

/**
 * Note with owner and collaborator details
 */
export interface NoteWithDetails extends Note {
  owner_name: string;
  owner_email: string;
  user_access?: string;
  collaborators: CollaboratorWithUser[];
}

/**
 * Online user in a note room
 */
export interface OnlineUser {
  id: string;
  name: string;
  email: string;
  socketId: string;
}

/**
 * Socket event names
 */
export enum SocketEvents {
  JOIN_NOTE = "join_note",
  LEAVE_NOTE = "leave_note",
  NOTE_UPDATE = "note_update",
  TITLE_UPDATE = "title_update",
  USER_JOINED = "user_joined",
  USER_LEFT = "user_left",
  TYPING_START = "typing_start",
  TYPING_STOP = "typing_stop",
  CURSOR_MOVE = "cursor_move",
  NOTE_DELETED = "note_deleted",
  COLLABORATOR_ADDED = "collaborator_added",
  COLLABORATOR_REMOVED = "collaborator_removed",
  ONLINE_USERS = "online_users",
  ERROR = "error",
}

/**
 * Share link response
 */
export interface ShareLinkResponse {
  shareToken: string;
  shareUrl: string;
}

/**
 * Note access check result
 */
export interface NoteAccessResult {
  canAccess: boolean;
  accessLevel: string | null;
}
