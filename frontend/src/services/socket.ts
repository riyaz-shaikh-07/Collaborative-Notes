import { io, Socket } from 'socket.io-client';
import {
  SocketEvents,
  OnlineUser,
  NoteUpdatePayload,
  TitleUpdatePayload,
  TypingPayload,
  Collaborator
} from '../types';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

class SocketService {
  private socket: Socket | null = null;
  private currentNoteId: string | null = null;

  connect(token: string): void {
    if (this.socket?.connected) {
      return;
    }

    this.socket = io(SOCKET_URL, {
      auth: { token },
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000
    });

    this.socket.on('connect', () => {
      console.log('[Socket] Connected');
    });

    this.socket.on('disconnect', (reason) => {
      console.log('[Socket] Disconnected:', reason);
    });

    this.socket.on('connect_error', (error) => {
      console.error('[Socket] Connection error:', error.message);
    });
  }

  disconnect(): void {
    if (this.socket) {
      this.leaveNote();
      this.socket.disconnect();
      this.socket = null;
    }
  }

  isConnected(): boolean {
    return this.socket?.connected ?? false;
  }

  // Room management
  joinNote(noteId: string): void {
    if (!this.socket) return;

    if (this.currentNoteId && this.currentNoteId !== noteId) {
      this.leaveNote();
    }

    this.currentNoteId = noteId;
    this.socket.emit(SocketEvents.JOIN_NOTE, noteId);
  }

  leaveNote(): void {
    if (!this.socket || !this.currentNoteId) return;

    this.socket.emit(SocketEvents.LEAVE_NOTE, this.currentNoteId);
    this.currentNoteId = null;
  }

  // Content updates
  updateContent(noteId: string, content: string): void {
    if (!this.socket) return;
    this.socket.emit(SocketEvents.NOTE_UPDATE, { noteId, content });
  }

  updateTitle(noteId: string, title: string): void {
    if (!this.socket) return;
    this.socket.emit(SocketEvents.TITLE_UPDATE, { noteId, title });
  }

  // Typing indicators
  startTyping(noteId: string): void {
    if (!this.socket) return;
    this.socket.emit(SocketEvents.TYPING_START, noteId);
  }

  stopTyping(noteId: string): void {
    if (!this.socket) return;
    this.socket.emit(SocketEvents.TYPING_STOP, noteId);
  }

  // Cursor position
  moveCursor(noteId: string, position: number): void {
    if (!this.socket) return;
    this.socket.emit(SocketEvents.CURSOR_MOVE, { noteId, position });
  }

  // Collaborator notifications
  notifyCollaboratorAdded(noteId: string, collaborator: Collaborator): void {
    if (!this.socket) return;
    this.socket.emit(SocketEvents.COLLABORATOR_ADDED, { noteId, collaborator });
  }

  notifyCollaboratorRemoved(noteId: string, collaboratorId: string): void {
    if (!this.socket) return;
    this.socket.emit(SocketEvents.COLLABORATOR_REMOVED, { noteId, collaboratorId });
  }

  // Event listeners
  onOnlineUsers(callback: (users: OnlineUser[]) => void): void {
    if (!this.socket) return;
    this.socket.on(SocketEvents.ONLINE_USERS, callback);
  }

  onUserJoined(callback: (user: OnlineUser) => void): void {
    if (!this.socket) return;
    this.socket.on(SocketEvents.USER_JOINED, callback);
  }

  onUserLeft(callback: (data: { id: string; socketId: string }) => void): void {
    if (!this.socket) return;
    this.socket.on(SocketEvents.USER_LEFT, callback);
  }

  onNoteUpdate(callback: (data: NoteUpdatePayload) => void): void {
    if (!this.socket) return;
    this.socket.on(SocketEvents.NOTE_UPDATE, callback);
  }

  onTitleUpdate(callback: (data: TitleUpdatePayload) => void): void {
    if (!this.socket) return;
    this.socket.on(SocketEvents.TITLE_UPDATE, callback);
  }

  onTypingStart(callback: (data: TypingPayload) => void): void {
    if (!this.socket) return;
    this.socket.on(SocketEvents.TYPING_START, callback);
  }

  onTypingStop(callback: (data: TypingPayload) => void): void {
    if (!this.socket) return;
    this.socket.on(SocketEvents.TYPING_STOP, callback);
  }

  onNoteDeleted(callback: (data: { noteId: string }) => void): void {
    if (!this.socket) return;
    this.socket.on(SocketEvents.NOTE_DELETED, callback);
  }

  onCollaboratorAdded(callback: (collaborator: Collaborator) => void): void {
    if (!this.socket) return;
    this.socket.on(SocketEvents.COLLABORATOR_ADDED, callback);
  }

  onCollaboratorRemoved(callback: (collaboratorId: string) => void): void {
    if (!this.socket) return;
    this.socket.on(SocketEvents.COLLABORATOR_REMOVED, callback);
  }

  onError(callback: (data: { message: string }) => void): void {
    if (!this.socket) return;
    this.socket.on(SocketEvents.ERROR, callback);
  }

  // Remove listeners
  removeAllListeners(): void {
    if (!this.socket) return;

    this.socket.off(SocketEvents.ONLINE_USERS);
    this.socket.off(SocketEvents.USER_JOINED);
    this.socket.off(SocketEvents.USER_LEFT);
    this.socket.off(SocketEvents.NOTE_UPDATE);
    this.socket.off(SocketEvents.TITLE_UPDATE);
    this.socket.off(SocketEvents.TYPING_START);
    this.socket.off(SocketEvents.TYPING_STOP);
    this.socket.off(SocketEvents.NOTE_DELETED);
    this.socket.off(SocketEvents.COLLABORATOR_ADDED);
    this.socket.off(SocketEvents.COLLABORATOR_REMOVED);
    this.socket.off(SocketEvents.ERROR);
  }
}

export const socketService = new SocketService();
