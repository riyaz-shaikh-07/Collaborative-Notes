import { Router } from "express";
import { noteController } from "../controllers/noteController";
import { authenticate } from "../middleware/auth";
import {
  validateNote,
  validateCollaborator,
  validateUUIDParam,
  validateSearch,
} from "../middleware/validation";

const router = Router();

/**
 * @route   GET /api/notes/shared/:token
 * @desc    Get note by share token (public access)
 * @access  Public
 */
router.get("/shared/:token", (req, res) =>
  noteController.getSharedNote(req, res)
);

// All routes below require authentication
router.use(authenticate);

/**
 * @route   POST /api/notes
 * @desc    Create a new note
 * @access  Private (Editor, Admin)
 */
router.post("/", validateNote, (req, res) =>
  noteController.createNote(req, res)
);

/**
 * @route   GET /api/notes
 * @desc    Get all notes for current user
 * @access  Private
 */
router.get("/", (req, res) => noteController.getUserNotes(req, res));

/**
 * @route   GET /api/notes/search
 * @desc    Search notes by title and content
 * @access  Private
 */
router.get("/search", validateSearch, (req, res) =>
  noteController.searchNotes(req, res)
);

/**
 * @route   GET /api/notes/:id
 * @desc    Get single note by ID
 * @access  Private (Owner, Collaborator, Admin)
 */
router.get("/:id", validateUUIDParam("id"), (req, res) =>
  noteController.getNoteById(req, res)
);

/**
 * @route   PUT /api/notes/:id
 * @desc    Update note
 * @access  Private (Owner, Editor Collaborator, Admin)
 */
router.put("/:id", validateUUIDParam("id"), validateNote, (req, res) =>
  noteController.updateNote(req, res)
);

/**
 * @route   DELETE /api/notes/:id
 * @desc    Delete note
 * @access  Private (Owner, Admin)
 */
router.delete("/:id", validateUUIDParam("id"), (req, res) =>
  noteController.deleteNote(req, res)
);

/**
 * @route   POST /api/notes/:id/collaborators
 * @desc    Add collaborator to note
 * @access  Private (Owner, Admin)
 */
router.post(
  "/:id/collaborators",
  validateUUIDParam("id"),
  validateCollaborator,
  (req, res) => noteController.addCollaborator(req, res)
);

/**
 * @route   DELETE /api/notes/:id/collaborators/:collaboratorId
 * @desc    Remove collaborator from note
 * @access  Private (Owner, Admin)
 */
router.delete(
  "/:id/collaborators/:collaboratorId",
  validateUUIDParam("id"),
  validateUUIDParam("collaboratorId"),
  (req, res) => noteController.removeCollaborator(req, res)
);

/**
 * @route   POST /api/notes/:id/share
 * @desc    Generate shareable link for note
 * @access  Private (Owner, Admin)
 */
router.post("/:id/share", validateUUIDParam("id"), (req, res) =>
  noteController.generateShareLink(req, res)
);

/**
 * @route   DELETE /api/notes/:id/share
 * @desc    Revoke shareable link for note
 * @access  Private (Owner, Admin)
 */
router.delete("/:id/share", validateUUIDParam("id"), (req, res) =>
  noteController.revokeShareLink(req, res)
);

export default router;
