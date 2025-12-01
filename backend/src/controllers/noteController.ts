import { Request, Response } from "express";
import { noteService } from "../services/noteService";
import { userService } from "../services/userService";
import { activityService } from "../services/activityService";
import { sendSuccess, sendError } from "../utils/helpers";
import { config } from "../config/env";
import {
  AuthRequest,
  ActivityAction,
  CollaboratorAccess,
  UserRole,
} from "../types";

/**
 * Note controller for CRUD operations and collaboration
 */
export class NoteController {
  /**
   * Create a new note
   * POST /api/notes
   */
  async createNote(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, "Authentication required.", 401);
        return;
      }

      // Check user role - viewers cannot create notes
      if (req.user.role === UserRole.VIEWER) {
        sendError(res, "Viewers cannot create notes.", 403);
        return;
      }

      const { title, content } = req.body;

      const note = await noteService.createNote(
        req.user.userId,
        title || "Untitled Note",
        content || ""
      );

      // Log activity
      await activityService.logActivity(
        req.user.userId,
        ActivityAction.CREATED_NOTE,
        note.id,
        { title: note.title }
      );

      const noteWithDetails = await noteService.getNoteWithDetails(note.id);

      sendSuccess(res, noteWithDetails, "Note created successfully.", 201);
    } catch (error) {
      console.error("[NoteController] Create note error:", error);
      sendError(res, "Failed to create note.");
    }
  }

  /**
   * Get all notes for current user
   * GET /api/notes
   */
  async getUserNotes(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, "Authentication required.", 401);
        return;
      }

      const notes = await noteService.getUserNotes(req.user.userId);

      sendSuccess(res, notes);
    } catch (error) {
      console.error("[NoteController] Get user notes error:", error);
      sendError(res, "Failed to retrieve notes.");
    }
  }

  /**
   * Get single note by ID
   * GET /api/notes/:id
   */
  async getNoteById(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, "Authentication required.", 401);
        return;
      }

      const { id } = req.params;

      // Check access permission
      const { canAccess, accessLevel } = await noteService.checkNoteAccess(
        id,
        req.user.userId
      );

      // Allow admin to access any note
      if (!canAccess && req.user.role !== UserRole.ADMIN) {
        sendError(res, "Note not found or access denied.", 404);
        return;
      }

      const note = await noteService.getNoteWithDetails(id);

      if (!note) {
        sendError(res, "Note not found.", 404);
        return;
      }

      // Log view activity
      await activityService.logActivity(
        req.user.userId,
        ActivityAction.VIEWED_NOTE,
        id
      );

      sendSuccess(res, { ...note, userAccess: accessLevel || "admin" });
    } catch (error) {
      console.error("[NoteController] Get note error:", error);
      sendError(res, "Failed to retrieve note.");
    }
  }

  /**
   * Update note
   * PUT /api/notes/:id
   */
  async updateNote(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, "Authentication required.", 401);
        return;
      }

      const { id } = req.params;
      const { title, content } = req.body;

      // Check edit permission
      const canEdit = await noteService.canEditNote(id, req.user.userId);

      if (!canEdit && req.user.role !== UserRole.ADMIN) {
        sendError(res, "You do not have permission to edit this note.", 403);
        return;
      }

      const note = await noteService.updateNote(id, { title, content });

      if (!note) {
        sendError(res, "Note not found.", 404);
        return;
      }

      // Log activity
      await activityService.logActivity(
        req.user.userId,
        ActivityAction.EDITED_NOTE,
        id,
        { title: note.title }
      );

      const noteWithDetails = await noteService.getNoteWithDetails(id);

      sendSuccess(res, noteWithDetails, "Note updated successfully.");
    } catch (error) {
      console.error("[NoteController] Update note error:", error);
      sendError(res, "Failed to update note.");
    }
  }

  /**
   * Delete note
   * DELETE /api/notes/:id
   */
  async deleteNote(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, "Authentication required.", 401);
        return;
      }

      const { id } = req.params;

      // Only owner or admin can delete
      const isOwner = await noteService.isNoteOwner(id, req.user.userId);

      if (!isOwner && req.user.role !== UserRole.ADMIN) {
        sendError(res, "Only the owner can delete this note.", 403);
        return;
      }

      // Get note details before deletion for logging
      const note = await noteService.getNoteById(id);

      if (!note) {
        sendError(res, "Note not found.", 404);
        return;
      }

      await noteService.deleteNote(id);

      // Log activity (note_id will be null since note is deleted)
      await activityService.logActivity(
        req.user.userId,
        ActivityAction.DELETED_NOTE,
        null,
        { noteTitle: note.title }
      );

      sendSuccess(res, null, "Note deleted successfully.");
    } catch (error) {
      console.error("[NoteController] Delete note error:", error);
      sendError(res, "Failed to delete note.");
    }
  }

  /**
   * Add collaborator to note
   * POST /api/notes/:id/collaborators
   */
  async addCollaborator(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, "Authentication required.", 401);
        return;
      }

      const { id } = req.params;
      const { email, access_level } = req.body;

      // Check if user is owner
      const isOwner = await noteService.isNoteOwner(id, req.user.userId);

      if (!isOwner && req.user.role !== UserRole.ADMIN) {
        sendError(res, "Only the owner can add collaborators.", 403);
        return;
      }

      // Find user by email
      const collaboratorUser = await userService.findByEmail(email);

      if (!collaboratorUser) {
        sendError(res, "No user found with this email address.", 404);
        return;
      }

      // Prevent adding self as collaborator
      if (collaboratorUser.id === req.user.userId) {
        sendError(res, "You cannot add yourself as a collaborator.", 400);
        return;
      }

      // Check if user is already the owner
      const note = await noteService.getNoteById(id);
      if (note && note.owner_id === collaboratorUser.id) {
        sendError(res, "This user is already the owner of the note.", 400);
        return;
      }

      const collaborator = await noteService.addCollaborator(
        id,
        collaboratorUser.id,
        access_level || CollaboratorAccess.VIEWER
      );

      if (!collaborator) {
        sendError(res, "Failed to add collaborator.");
        return;
      }

      // Log activity
      await activityService.logActivity(
        req.user.userId,
        ActivityAction.ADDED_COLLABORATOR,
        id,
        { collaboratorEmail: email, accessLevel: access_level || "viewer" }
      );

      sendSuccess(res, collaborator, "Collaborator added successfully.");
    } catch (error) {
      console.error("[NoteController] Add collaborator error:", error);
      sendError(res, "Failed to add collaborator.");
    }
  }

  /**
   * Remove collaborator from note
   * DELETE /api/notes/:id/collaborators/:collaboratorId
   */
  async removeCollaborator(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, "Authentication required.", 401);
        return;
      }

      const { id, collaboratorId } = req.params;

      // Check if user is owner
      const isOwner = await noteService.isNoteOwner(id, req.user.userId);

      if (!isOwner && req.user.role !== UserRole.ADMIN) {
        sendError(res, "Only the owner can remove collaborators.", 403);
        return;
      }

      const removed = await noteService.removeCollaborator(id, collaboratorId);

      if (!removed) {
        sendError(res, "Collaborator not found.", 404);
        return;
      }

      // Log activity
      await activityService.logActivity(
        req.user.userId,
        ActivityAction.REMOVED_COLLABORATOR,
        id,
        { collaboratorId }
      );

      sendSuccess(res, null, "Collaborator removed successfully.");
    } catch (error) {
      console.error("[NoteController] Remove collaborator error:", error);
      sendError(res, "Failed to remove collaborator.");
    }
  }

  /**
   * Generate shareable link for note
   * POST /api/notes/:id/share
   */
  async generateShareLink(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, "Authentication required.", 401);
        return;
      }

      const { id } = req.params;

      // Check if user is owner
      const isOwner = await noteService.isNoteOwner(id, req.user.userId);

      if (!isOwner && req.user.role !== UserRole.ADMIN) {
        sendError(res, "Only the owner can generate share links.", 403);
        return;
      }

      const shareToken = await noteService.generateShareLink(id);

      // Log activity
      await activityService.logActivity(
        req.user.userId,
        ActivityAction.GENERATED_SHARE_LINK,
        id
      );

      const shareUrl = `${config.cors.frontendUrl}/shared/${shareToken}`;

      sendSuccess(
        res,
        { shareToken, shareUrl },
        "Share link generated successfully."
      );
    } catch (error) {
      console.error("[NoteController] Generate share link error:", error);
      sendError(res, "Failed to generate share link.");
    }
  }

  /**
   * Revoke shareable link for note
   * DELETE /api/notes/:id/share
   */
  async revokeShareLink(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, "Authentication required.", 401);
        return;
      }

      const { id } = req.params;

      // Check if user is owner
      const isOwner = await noteService.isNoteOwner(id, req.user.userId);

      if (!isOwner && req.user.role !== UserRole.ADMIN) {
        sendError(res, "Only the owner can revoke share links.", 403);
        return;
      }

      await noteService.revokeShareLink(id);

      sendSuccess(res, null, "Share link revoked successfully.");
    } catch (error) {
      console.error("[NoteController] Revoke share link error:", error);
      sendError(res, "Failed to revoke share link.");
    }
  }

  /**
   * Get note by share token (public access)
   * GET /api/notes/shared/:token
   */
  async getSharedNote(req: Request, res: Response): Promise<void> {
    try {
      const { token } = req.params;

      const note = await noteService.getNoteByShareToken(token);

      if (!note) {
        sendError(res, "Shared note not found or link has expired.", 404);
        return;
      }

      // Return read-only note data
      sendSuccess(res, {
        id: note.id,
        title: note.title,
        content: note.content,
        owner_name: note.owner_name,
        created_at: note.created_at,
        updated_at: note.updated_at,
      });
    } catch (error) {
      console.error("[NoteController] Get shared note error:", error);
      sendError(res, "Failed to retrieve shared note.");
    }
  }

  /**
   * Search notes
   * GET /api/notes/search
   */
  async searchNotes(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, "Authentication required.", 401);
        return;
      }

      const { query, page, limit } = req.query;

      const results = await noteService.searchNotes(
        req.user.userId,
        query as string,
        page ? parseInt(page as string, 10) : undefined,
        limit ? parseInt(limit as string, 10) : undefined
      );

      sendSuccess(res, results);
    } catch (error) {
      console.error("[NoteController] Search notes error:", error);
      sendError(res, "Failed to search notes.");
    }
  }
}

export const noteController = new NoteController();
