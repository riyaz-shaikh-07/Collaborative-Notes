import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Plus,
  Search,
  FileText,
  Clock,
  Users,
  MoreVertical,
  Trash2,
  Share2
} from 'lucide-react';
import { useNotesStore } from '../stores/notesStore';
import { useAuthStore } from '../stores/authStore';
import { Button, Loading, Modal } from '../components/common';
import { NoteWithDetails } from '../types';
import toast from 'react-hot-toast';

export const DashboardPage: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [deleteModal, setDeleteModal] = useState<NoteWithDetails | null>(null);
  const { notes, searchResults, isLoading, fetchNotes, searchNotes, clearSearch, deleteNote, createNote } = useNotesStore();
  const { user } = useAuthStore();
  const navigate = useNavigate();

  useEffect(() => {
    fetchNotes();
  }, [fetchNotes]);

  useEffect(() => {
    if (searchQuery.trim()) {
      const debounce = setTimeout(() => {
        searchNotes(searchQuery);
      }, 300);
      return () => clearTimeout(debounce);
    } else {
      clearSearch();
    }
  }, [searchQuery, searchNotes, clearSearch]);

  const handleCreateNote = async () => {
    try {
      const note = await createNote();
      navigate(`/notes/${note.id}`);
      toast.success('Note created');
    } catch (error) {
      toast.error('Failed to create note');
    }
  };

  const handleDeleteNote = async () => {
    if (!deleteModal) return;
    try {
      await deleteNote(deleteModal.id);
      toast.success('Note deleted');
      setDeleteModal(null);
    } catch (error) {
      toast.error('Failed to delete note');
    }
  };

  const displayNotes = searchQuery.trim() ? searchResults : notes;

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  if (isLoading && notes.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loading size="lg" text="Loading notes..." />
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Notes</h1>
          <p className="text-gray-600 mt-1">
            {notes.length} note{notes.length !== 1 ? 's' : ''} total
          </p>
        </div>
        <Button onClick={handleCreateNote} leftIcon={<Plus className="w-4 h-4" />}>
          New Note
        </Button>
      </div>

      {/* Search */}
      <div className="relative mb-6">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
        <input
          type="text"
          placeholder="Search notes..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent"
        />
      </div>

      {/* Notes grid */}
      {displayNotes.length === 0 ? (
        <div className="text-center py-12">
          <FileText className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            {searchQuery ? 'No notes found' : 'No notes yet'}
          </h3>
          <p className="text-gray-600 mb-4">
            {searchQuery
              ? 'Try a different search term'
              : 'Create your first note to get started'}
          </p>
          {!searchQuery && (
            <Button onClick={handleCreateNote} leftIcon={<Plus className="w-4 h-4" />}>
              Create Note
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {displayNotes.map((note) => (
            <NoteCard
              key={note.id}
              note={note}
              currentUserId={user?.id || ''}
              onDelete={() => setDeleteModal(note)}
            />
          ))}
        </div>
      )}

      {/* Delete confirmation modal */}
      <Modal
        isOpen={!!deleteModal}
        onClose={() => setDeleteModal(null)}
        title="Delete Note"
      >
        <p className="text-gray-600 mb-6">
          Are you sure you want to delete "{deleteModal?.title}"? This action
          cannot be undone.
        </p>
        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setDeleteModal(null)}>
            Cancel
          </Button>
          <Button variant="danger" onClick={handleDeleteNote}>
            Delete
          </Button>
        </div>
      </Modal>
    </div>
  );
};

// Note Card Component
interface NoteCardProps {
  note: NoteWithDetails;
  currentUserId: string;
  onDelete: () => void;
}

const NoteCard: React.FC<NoteCardProps> = ({ note, currentUserId, onDelete }) => {
  const [showMenu, setShowMenu] = useState(false);
  const isOwner = note.owner_id === currentUserId;

  return (
    <div className="bg-white rounded-xl border border-gray-200 hover:border-gray-300 hover:shadow-md transition-all">
      <Link to={`/notes/${note.id}`} className="block p-5">
        <h3 className="font-semibold text-gray-900 mb-2 line-clamp-1">
          {note.title || 'Untitled Note'}
        </h3>
        <p className="text-sm text-gray-600 line-clamp-2 mb-4">
          {note.content || 'No content'}
        </p>
        <div className="flex items-center gap-4 text-xs text-gray-500">
          <span className="flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            {formatDate(note.updated_at)}
          </span>
          {note.collaborators.length > 0 && (
            <span className="flex items-center gap-1">
              <Users className="w-3.5 h-3.5" />
              {note.collaborators.length}
            </span>
          )}
          {note.is_public && (
            <span className="flex items-center gap-1">
              <Share2 className="w-3.5 h-3.5" />
              Shared
            </span>
          )}
        </div>
      </Link>

      {/* Actions menu */}
      {isOwner && (
        <div className="relative px-5 pb-4">
          <div className="flex items-center justify-between border-t border-gray-100 pt-3">
            <span className="text-xs text-gray-500">
              {isOwner ? 'Owner' : note.user_access}
            </span>
            <div className="relative">
              <button
                onClick={() => setShowMenu(!showMenu)}
                className="p-1 rounded-lg hover:bg-gray-100"
              >
                <MoreVertical className="w-4 h-4 text-gray-400" />
              </button>
              {showMenu && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setShowMenu(false)}
                  />
                  <div className="absolute right-0 bottom-full mb-1 w-36 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-20">
                    <button
                      onClick={() => {
                        setShowMenu(false);
                        onDelete();
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                      Delete
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const formatDate = (date: string) => {
  return new Date(date).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric'
  });
};
