import axios, { AxiosInstance, AxiosError } from 'axios';
import {
  ApiResponse,
  AuthResponse,
  User,
  NoteWithDetails,
  Collaborator,
  ActivityLog,
  PaginatedResponse,
  ShareLinkResponse,
  CollaboratorAccess
} from '../types';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

class ApiService {
  private api: AxiosInstance;

  constructor() {
    this.api = axios.create({
      baseURL: API_URL,
      headers: {
        'Content-Type': 'application/json'
      }
    });

    // Request interceptor to add auth token
    this.api.interceptors.request.use(
      (config) => {
        const token = localStorage.getItem('token');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor for error handling
    this.api.interceptors.response.use(
      (response) => response,
      (error: AxiosError<ApiResponse>) => {
        if (error.response?.status === 401) {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          window.location.href = '/login';
        }
        return Promise.reject(error);
      }
    );
  }

  // Auth endpoints
  async register(email: string, password: string, name: string): Promise<AuthResponse> {
    const response = await this.api.post<ApiResponse<AuthResponse>>('/auth/register', {
      email,
      password,
      name
    });
    return response.data.data!;
  }

  async login(email: string, password: string): Promise<AuthResponse> {
    const response = await this.api.post<ApiResponse<AuthResponse>>('/auth/login', {
      email,
      password
    });
    return response.data.data!;
  }

  async getProfile(): Promise<User> {
    const response = await this.api.get<ApiResponse<User>>('/auth/profile');
    return response.data.data!;
  }

  async updateProfile(name: string): Promise<User> {
    const response = await this.api.put<ApiResponse<User>>('/auth/profile', { name });
    return response.data.data!;
  }

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    await this.api.put('/auth/change-password', { currentPassword, newPassword });
  }

  // Notes endpoints
  async getNotes(): Promise<NoteWithDetails[]> {
    const response = await this.api.get<ApiResponse<NoteWithDetails[]>>('/notes');
    return response.data.data!;
  }

  async getNote(id: string): Promise<NoteWithDetails> {
    const response = await this.api.get<ApiResponse<NoteWithDetails>>(`/notes/${id}`);
    return response.data.data!;
  }

  async createNote(title?: string, content?: string): Promise<NoteWithDetails> {
    const response = await this.api.post<ApiResponse<NoteWithDetails>>('/notes', {
      title,
      content
    });
    return response.data.data!;
  }

  async updateNote(id: string, updates: { title?: string; content?: string }): Promise<NoteWithDetails> {
    const response = await this.api.put<ApiResponse<NoteWithDetails>>(`/notes/${id}`, updates);
    return response.data.data!;
  }

  async deleteNote(id: string): Promise<void> {
    await this.api.delete(`/notes/${id}`);
  }

  async searchNotes(query: string, page = 1, limit = 20): Promise<PaginatedResponse<NoteWithDetails>> {
    const response = await this.api.get<ApiResponse<PaginatedResponse<NoteWithDetails>>>('/notes/search', {
      params: { query, page, limit }
    });
    return response.data.data!;
  }

  // Collaborator endpoints
  async addCollaborator(
    noteId: string,
    email: string,
    accessLevel: CollaboratorAccess = CollaboratorAccess.VIEWER
  ): Promise<Collaborator> {
    const response = await this.api.post<ApiResponse<Collaborator>>(`/notes/${noteId}/collaborators`, {
      email,
      access_level: accessLevel
    });
    return response.data.data!;
  }

  async removeCollaborator(noteId: string, collaboratorId: string): Promise<void> {
    await this.api.delete(`/notes/${noteId}/collaborators/${collaboratorId}`);
  }

  // Share link endpoints
  async generateShareLink(noteId: string): Promise<ShareLinkResponse> {
    const response = await this.api.post<ApiResponse<ShareLinkResponse>>(`/notes/${noteId}/share`);
    return response.data.data!;
  }

  async revokeShareLink(noteId: string): Promise<void> {
    await this.api.delete(`/notes/${noteId}/share`);
  }

  async getSharedNote(token: string): Promise<NoteWithDetails> {
    const response = await this.api.get<ApiResponse<NoteWithDetails>>(`/notes/shared/${token}`);
    return response.data.data!;
  }

  // Activity endpoints
  async getActivities(page = 1, limit = 20): Promise<PaginatedResponse<ActivityLog>> {
    const response = await this.api.get<ApiResponse<PaginatedResponse<ActivityLog>>>('/activities', {
      params: { page, limit }
    });
    return response.data.data!;
  }

  async getRecentActivities(limit = 10): Promise<ActivityLog[]> {
    const response = await this.api.get<ApiResponse<ActivityLog[]>>('/activities/recent', {
      params: { limit }
    });
    return response.data.data!;
  }

  async getNoteActivities(noteId: string, page = 1, limit = 20): Promise<PaginatedResponse<ActivityLog>> {
    const response = await this.api.get<ApiResponse<PaginatedResponse<ActivityLog>>>(`/activities/note/${noteId}`, {
      params: { page, limit }
    });
    return response.data.data!;
  }

  async getActivityStats(): Promise<Record<string, number>> {
    const response = await this.api.get<ApiResponse<Record<string, number>>>('/activities/stats');
    return response.data.data!;
  }

  async getAllActivities(page = 1, limit = 20): Promise<PaginatedResponse<ActivityLog>> {
    const response = await this.api.get<ApiResponse<PaginatedResponse<ActivityLog>>>('/activities/all', {
      params: { page, limit }
    });
    return response.data.data!;
  }

  // Admin endpoints
  async getAllUsers(): Promise<User[]> {
    const response = await this.api.get<ApiResponse<User[]>>('/admin/users');
    return response.data.data!;
  }

  async getUserById(userId: string): Promise<User> {
    const response = await this.api.get<ApiResponse<User>>(`/admin/users/${userId}`);
    return response.data.data!;
  }

  async updateUserRole(userId: string, role: string): Promise<User> {
    const response = await this.api.put<ApiResponse<User>>(`/admin/users/${userId}/role`, { role });
    return response.data.data!;
  }

  async deleteUser(userId: string): Promise<void> {
    await this.api.delete(`/admin/users/${userId}`);
  }

  async getAdminStats(): Promise<{ users: Record<string, number>; totalUsers: number }> {
    const response = await this.api.get<ApiResponse<{ users: Record<string, number>; totalUsers: number }>>('/admin/stats');
    return response.data.data!;
  }
}

export const api = new ApiService();
