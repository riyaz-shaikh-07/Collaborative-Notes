import { create } from 'zustand';
import { NoteWithDetails, OnlineUser, CollaboratorAccess, Collaborator } from '../types';
import { api } from '../services/api';

interface NotesState {
  notes: NoteWithDetails[];
  currentNote: NoteWithDetails | null;
  onlineUsers: OnlineUser[];
  typingUsers: Set<string>;
  searchResults: NoteWithDetails[];
  isLoading: boolean;
  error: string | null;

  // Note actions
  fetchNotes: () => Promise<void>;
  fetchNote: (id: string) => Promise<void>;
  createNote: (title?: string, content?: string) => Promise<NoteWithDetails>;
  updateNote: (id: string, updates: { title?: string; content?: string }) => Promise<void>;
  deleteNote: (id: string) => Promise<void>;
  
  // Collaborator actions
  addCollaborator: (noteId: string, email: string, accessLevel: CollaboratorAccess) => Promise<Collaborator>;
  removeCollaborator: (noteId: string, collaboratorId: string) => Promise<void>;
  
  // Share link actions
  generateShareLink: (noteId: string) => Promise<{ shareToken: string; shareUrl: string }>;
  revokeShareLink: (noteId: string) => Promise<void>;
  
  // Search actions
  searchNotes: (query: string) => Promise<void>;
  clearSearch: () => void;
  
  // Real-time actions
  setOnlineUsers: (users: OnlineUser[]) => void;
  addOnlineUser: (user: OnlineUser) => void;
  removeOnlineUser: (userId: string) => void;
  addTypingUser: (userId: string) => void;
  removeTypingUser: (userId: string) => void;
  
  // Local updates (for optimistic UI)
  updateCurrentNoteContent: (content: string) => void;
  updateCurrentNoteTitle: (title: string) => void;
  setCurrentNote: (note: NoteWithDetails | null) => void;
  
  // Error handling
  clearError: () => void;
}

export const useNotesStore = create<NotesState>()((set, get) => ({
  notes: [],
  currentNote: null,
  onlineUsers: [],
  typingUsers: new Set(),
  searchResults: [],
  isLoading: false,
  error: null,

  // Note actions
  fetchNotes: async () => {
    set({ isLoading: true, error: null });
    try {
      const notes = await api.getNotes();
      set({ notes, isLoading: false });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch notes';
      set({ error: message, isLoading: false });
    }
  },

  fetchNote: async (id: string) => {
    set({ isLoading: true, error: null });
    try {
      const note = await api.getNote(id);
      set({ currentNote: note, isLoading: false });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch note';
      set({ error: message, isLoading: false, currentNote: null });
      throw error;
    }
  },

  createNote: async (title?: string, content?: string) => {
    set({ isLoading: true, error: null });
    try {
      const note = await api.createNote(title, content);
      set((state) => ({
        notes: [note, ...state.notes],
        isLoading: false
      }));
      return note;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to create note';
      set({ error: message, isLoading: false });
      throw error;
    }
  },

  updateNote: async (id: string, updates: { title?: string; content?: string }) => {
    try {
      const note = await api.updateNote(id, updates);
      set((state) => ({
        notes: state.notes.map((n) => (n.id === id ? note : n)),
        currentNote: state.currentNote?.id === id ? note : state.currentNote
      }));
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update note';
      set({ error: message });
      throw error;
    }
  },

  deleteNote: async (id: string) => {
    set({ isLoading: true, error: null });
    try {
      await api.deleteNote(id);
      set((state) => ({
        notes: state.notes.filter((n) => n.id !== id),
        currentNote: state.currentNote?.id === id ? null : state.currentNote,
        isLoading: false
      }));
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to delete note';
      set({ error: message, isLoading: false });
      throw error;
    }
  },

  // Collaborator actions
  addCollaborator: async (noteId: string, email: string, accessLevel: CollaboratorAccess) => {
    try {
      const collaborator = await api.addCollaborator(noteId, email, accessLevel);
      set((state) => {
        if (state.currentNote?.id === noteId) {
          return {
            currentNote: {
              ...state.currentNote,
              collaborators: [...state.currentNote.collaborators, collaborator]
            }
          };
        }
        return state;
      });
      return collaborator;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to add collaborator';
      set({ error: message });
      throw error;
    }
  },

  removeCollaborator: async (noteId: string, collaboratorId: string) => {
    try {
      await api.removeCollaborator(noteId, collaboratorId);
      set((state) => {
        if (state.currentNote?.id === noteId) {
          return {
            currentNote: {
              ...state.currentNote,
              collaborators: state.currentNote.collaborators.filter(
                (c) => c.user_id !== collaboratorId
              )
            }
          };
        }
        return state;
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to remove collaborator';
      set({ error: message });
      throw error;
    }
  },

  // Share link actions
  generateShareLink: async (noteId: string) => {
    try {
      const result = await api.generateShareLink(noteId);
      set((state) => {
        if (state.currentNote?.id === noteId) {
          return {
            currentNote: {
              ...state.currentNote,
              share_token: result.shareToken,
              is_public: true
            }
          };
        }
        return state;
      });
      return result;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to generate share link';
      set({ error: message });
      throw error;
    }
  },

  revokeShareLink: async (noteId: string) => {
    try {
      await api.revokeShareLink(noteId);
      set((state) => {
        if (state.currentNote?.id === noteId) {
          return {
            currentNote: {
              ...state.currentNote,
              share_token: null,
              is_public: false
            }
          };
        }
        return state;
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to revoke share link';
      set({ error: message });
      throw error;
    }
  },

  // Search actions
  searchNotes: async (query: string) => {
    set({ isLoading: true, error: null });
    try {
      const result = await api.searchNotes(query);
      set({ searchResults: result.data, isLoading: false });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Search failed';
      set({ error: message, isLoading: false });
    }
  },

  clearSearch: () => set({ searchResults: [] }),

  // Real-time actions
  setOnlineUsers: (users: OnlineUser[]) => set({ onlineUsers: users }),

  addOnlineUser: (user: OnlineUser) =>
    set((state) => {
      const exists = state.onlineUsers.some((u) => u.id === user.id);
      if (exists) return state;
      return { onlineUsers: [...state.onlineUsers, user] };
    }),

  removeOnlineUser: (userId: string) =>
    set((state) => ({
      onlineUsers: state.onlineUsers.filter((u) => u.id !== userId)
    })),

  addTypingUser: (userId: string) =>
    set((state) => {
      const newTypingUsers = new Set(state.typingUsers);
      newTypingUsers.add(userId);
      return { typingUsers: newTypingUsers };
    }),

  removeTypingUser: (userId: string) =>
    set((state) => {
      const newTypingUsers = new Set(state.typingUsers);
      newTypingUsers.delete(userId);
      return { typingUsers: newTypingUsers };
    }),

  // Local updates
  updateCurrentNoteContent: (content: string) =>
    set((state) => {
      if (!state.currentNote) return state;
      return {
        currentNote: { ...state.currentNote, content }
      };
    }),

  updateCurrentNoteTitle: (title: string) =>
    set((state) => {
      if (!state.currentNote) return state;
      return {
        currentNote: { ...state.currentNote, title }
      };
    }),

  setCurrentNote: (note: NoteWithDetails | null) => set({ currentNote: note }),

  clearError: () => set({ error: null })
}));
