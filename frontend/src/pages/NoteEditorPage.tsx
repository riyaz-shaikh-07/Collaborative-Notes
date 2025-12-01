import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Users,
  Share2,
  UserPlus,
  Trash2,
  Link as LinkIcon,
  X,
  Check,
  Copy
} from 'lucide-react';
import { useNotesStore } from '../stores/notesStore';
import { useAuthStore } from '../stores/authStore';
import { socketService } from '../services/socket';
import { Button, Loading, Modal, Input } from '../components/common';
import { CollaboratorAccess, OnlineUser } from '../types';
import toast from 'react-hot-toast';

export const NoteEditorPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const {
    currentNote,
    onlineUsers,
    typingUsers,
    isLoading,
    fetchNote,
    updateNote,
    deleteNote,
    addCollaborator,
    removeCollaborator,
    generateShareLink,
    revokeShareLink,
    setOnlineUsers,
    addOnlineUser,
    removeOnlineUser,
    addTypingUser,
    removeTypingUser,
    updateCurrentNoteContent,
    updateCurrentNoteTitle,
    setCurrentNote
  } = useNotesStore();

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [showCollaboratorModal, setShowCollaboratorModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [collaboratorEmail, setCollaboratorEmail] = useState('');
  const [collaboratorAccess, setCollaboratorAccess] = useState<CollaboratorAccess>(
    CollaboratorAccess.VIEWER
  );
  const [shareUrl, setShareUrl] = useState('');

  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isLocalUpdate = useRef(false);

  // Fetch note and setup socket
  useEffect(() => {
    if (!id) return;

    fetchNote(id).catch(() => {
      toast.error('Note not found');
      navigate('/dashboard');
    });

    return () => {
      socketService.leaveNote();
      socketService.removeAllListeners();
      setCurrentNote(null);
    };
  }, [id, fetchNote, navigate, setCurrentNote]);

  // Initialize socket listeners
  useEffect(() => {
    if (!id || !currentNote) return;

    // Join the note room
    socketService.joinNote(id);

    // Set initial values
    setTitle(currentNote.title);
    setContent(currentNote.content);
    if (currentNote.share_token) {
      setShareUrl(`${window.location.origin}/shared/${currentNote.share_token}`);
    }

    // Online users
    socketService.onOnlineUsers((users: OnlineUser[]) => {
      setOnlineUsers(users);
    });

    socketService.onUserJoined((user: OnlineUser) => {
      addOnlineUser(user);
      toast.success(`${user.name} joined`);
    });

    socketService.onUserLeft((data) => {
      removeOnlineUser(data.id);
    });

    // Content updates
    socketService.onNoteUpdate((data) => {
      if (data.userId !== user?.id) {
        isLocalUpdate.current = true;
        setContent(data.content);
        updateCurrentNoteContent(data.content);
        isLocalUpdate.current = false;
      }
    });

    socketService.onTitleUpdate((data) => {
      if (data.userId !== user?.id) {
        isLocalUpdate.current = true;
        setTitle(data.title);
        updateCurrentNoteTitle(data.title);
        isLocalUpdate.current = false;
      }
    });

    // Typing indicators
    socketService.onTypingStart((data) => {
      if (data.userId !== user?.id) {
        addTypingUser(data.userId);
      }
    });

    socketService.onTypingStop((data) => {
      removeTypingUser(data.userId);
    });

    // Note deleted
    socketService.onNoteDeleted(() => {
      toast.error('This note has been deleted');
      navigate('/dashboard');
    });

    // Errors
    socketService.onError((data) => {
      toast.error(data.message);
    });

    return () => {
      socketService.removeAllListeners();
    };
  }, [id, currentNote?.id]);

  // Handle content change
  const handleContentChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      const newContent = e.target.value;
      setContent(newContent);
      updateCurrentNoteContent(newContent);

      if (!id || isLocalUpdate.current) return;

      // Typing indicator
      socketService.startTyping(id);
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      typingTimeoutRef.current = setTimeout(() => {
        socketService.stopTyping(id);
      }, 1000);

      // Debounced save and broadcast
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
      saveTimeoutRef.current = setTimeout(() => {
        socketService.updateContent(id, newContent);
        updateNote(id, { content: newContent }).catch(() => {});
      }, 500);
    },
    [id, updateNote, updateCurrentNoteContent]
  );

  // Handle title change
  const handleTitleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const newTitle = e.target.value;
      setTitle(newTitle);
      updateCurrentNoteTitle(newTitle);

      if (!id || isLocalUpdate.current) return;

      // Debounced save and broadcast
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
      saveTimeoutRef.current = setTimeout(() => {
        socketService.updateTitle(id, newTitle);
        updateNote(id, { title: newTitle }).catch(() => {});
      }, 500);
    },
    [id, updateNote, updateCurrentNoteTitle]
  );

  // Add collaborator
  const handleAddCollaborator = async () => {
    if (!id || !collaboratorEmail) return;

    try {
      const collab = await addCollaborator(id, collaboratorEmail, collaboratorAccess);
      socketService.notifyCollaboratorAdded(id, collab);
      toast.success('Collaborator added');
      setCollaboratorEmail('');
      setShowCollaboratorModal(false);
    } catch (error) {
      toast.error('Failed to add collaborator');
    }
  };

  // Remove collaborator
  const handleRemoveCollaborator = async (collaboratorId: string) => {
    if (!id) return;

    try {
      await removeCollaborator(id, collaboratorId);
      socketService.notifyCollaboratorRemoved(id, collaboratorId);
      toast.success('Collaborator removed');
    } catch (error) {
      toast.error('Failed to remove collaborator');
    }
  };

  // Generate share link
  const handleGenerateShareLink = async () => {
    if (!id) return;

    try {
      const result = await generateShareLink(id);
      setShareUrl(result.shareUrl);
      toast.success('Share link generated');
    } catch (error) {
      toast.error('Failed to generate share link');
    }
  };

  // Revoke share link
  const handleRevokeShareLink = async () => {
    if (!id) return;

    try {
      await revokeShareLink(id);
      setShareUrl('');
      toast.success('Share link revoked');
    } catch (error) {
      toast.error('Failed to revoke share link');
    }
  };

  // Copy share link
  const copyShareLink = () => {
    navigator.clipboard.writeText(shareUrl);
    toast.success('Link copied to clipboard');
  };

  // Delete note
  const handleDeleteNote = async () => {
    if (!id) return;

    try {
      await deleteNote(id);
      toast.success('Note deleted');
      navigate('/dashboard');
    } catch (error) {
      toast.error('Failed to delete note');
    }
  };

  const isOwner = currentNote?.owner_id === user?.id;
  const canEdit =
    isOwner ||
    currentNote?.user_access === 'editor' ||
    user?.role === 'admin';

  if (isLoading || !currentNote) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loading size="lg" text="Loading note..." />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <button
          onClick={() => navigate('/dashboard')}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-900"
        >
          <ArrowLeft className="w-5 h-5" />
          Back
        </button>

        <div className="flex items-center gap-3">
          {/* Online users */}
          {onlineUsers.length > 0 && (
            <div className="flex items-center gap-2 px-3 py-1.5 bg-green-50 text-green-700 rounded-full text-sm">
              <Users className="w-4 h-4" />
              {onlineUsers.length} online
            </div>
          )}

          {/* Typing indicator */}
          {typingUsers.size > 0 && (
            <span className="text-sm text-gray-500 animate-pulse">
              Someone is typing...
            </span>
          )}

          {isOwner && (
            <>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowShareModal(true)}
                leftIcon={<Share2 className="w-4 h-4" />}
              >
                Share
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowCollaboratorModal(true)}
                leftIcon={<UserPlus className="w-4 h-4" />}
              >
                Invite
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowDeleteModal(true)}
                leftIcon={<Trash2 className="w-4 h-4" />}
                className="text-red-600 hover:bg-red-50"
              >
                Delete
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Editor */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {/* Title */}
        <input
          type="text"
          value={title}
          onChange={handleTitleChange}
          placeholder="Note title"
          disabled={!canEdit}
          className="w-full px-6 py-4 text-2xl font-bold border-b border-gray-200 focus:outline-none disabled:bg-gray-50"
        />

        {/* Content */}
        <textarea
          value={content}
          onChange={handleContentChange}
          placeholder="Start writing..."
          disabled={!canEdit}
          className="w-full px-6 py-4 min-h-[500px] resize-none focus:outline-none disabled:bg-gray-50"
        />
      </div>

      {/* Collaborators list */}
      {currentNote.collaborators.length > 0 && (
        <div className="mt-6 bg-white rounded-xl border border-gray-200 p-4">
          <h3 className="font-semibold text-gray-900 mb-3">Collaborators</h3>
          <div className="space-y-2">
            {currentNote.collaborators.map((collab) => (
              <div
                key={collab.id}
                className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded-lg"
              >
                <div>
                  <p className="font-medium text-gray-900">{collab.user_name}</p>
                  <p className="text-sm text-gray-500">{collab.user_email}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs px-2 py-1 bg-gray-200 rounded-full">
                    {collab.access_level}
                  </span>
                  {isOwner && (
                    <button
                      onClick={() => handleRemoveCollaborator(collab.user_id)}
                      className="text-red-500 hover:text-red-700"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add Collaborator Modal */}
      <Modal
        isOpen={showCollaboratorModal}
        onClose={() => setShowCollaboratorModal(false)}
        title="Add Collaborator"
      >
        <div className="space-y-4">
          <Input
            label="Email address"
            type="email"
            placeholder="collaborator@example.com"
            value={collaboratorEmail}
            onChange={(e) => setCollaboratorEmail(e.target.value)}
          />
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Access level
            </label>
            <div className="flex gap-3">
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name="access"
                  checked={collaboratorAccess === CollaboratorAccess.VIEWER}
                  onChange={() => setCollaboratorAccess(CollaboratorAccess.VIEWER)}
                  className="text-sky-600"
                />
                <span>Viewer</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name="access"
                  checked={collaboratorAccess === CollaboratorAccess.EDITOR}
                  onChange={() => setCollaboratorAccess(CollaboratorAccess.EDITOR)}
                  className="text-sky-600"
                />
                <span>Editor</span>
              </label>
            </div>
          </div>
          <div className="flex justify-end gap-3 mt-6">
            <Button variant="secondary" onClick={() => setShowCollaboratorModal(false)}>
              Cancel
            </Button>
            <Button onClick={handleAddCollaborator}>Add Collaborator</Button>
          </div>
        </div>
      </Modal>

      {/* Share Modal */}
      <Modal
        isOpen={showShareModal}
        onClose={() => setShowShareModal(false)}
        title="Share Note"
      >
        <div className="space-y-4">
          {shareUrl || currentNote.share_token ? (
            <div>
              <p className="text-sm text-gray-600 mb-3">
                Anyone with this link can view the note (read-only).
              </p>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={shareUrl || `${window.location.origin}/shared/${currentNote.share_token}`}
                  readOnly
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-sm"
                />
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={copyShareLink}
                  leftIcon={<Copy className="w-4 h-4" />}
                >
                  Copy
                </Button>
              </div>
              <Button
                variant="danger"
                size="sm"
                className="mt-4"
                onClick={handleRevokeShareLink}
              >
                Revoke Link
              </Button>
            </div>
          ) : (
            <div>
              <p className="text-sm text-gray-600 mb-4">
                Generate a public link to share this note with anyone.
              </p>
              <Button
                onClick={handleGenerateShareLink}
                leftIcon={<LinkIcon className="w-4 h-4" />}
              >
                Generate Share Link
              </Button>
            </div>
          )}
        </div>
      </Modal>

      {/* Delete Modal */}
      <Modal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        title="Delete Note"
      >
        <p className="text-gray-600 mb-6">
          Are you sure you want to delete this note? This action cannot be undone.
        </p>
        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setShowDeleteModal(false)}>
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
