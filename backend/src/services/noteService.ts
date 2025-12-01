import { query } from "../config/database";
import {
  Note,
  NoteWithDetails,
  CollaboratorAccess,
  CollaboratorWithUser,
  NoteAccessResult,
  PaginatedResponse,
} from "../types";
import { generateSecureToken, parsePagination } from "../utils/helpers";

/**
 * Note service for CRUD operations and collaboration
 */
export class NoteService {
  /**
   * Create a new note
   */
  async createNote(
    ownerId: string,
    title: string = "Untitled Note",
    content: string = ""
  ): Promise<Note> {
    const result = await query<Note>(
      `INSERT INTO notes (title, content, owner_id)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [title.trim(), content, ownerId]
    );
    return result.rows[0];
  }

  /**
   * Get note by ID
   */
  async getNoteById(noteId: string): Promise<Note | null> {
    const result = await query<Note>("SELECT * FROM notes WHERE id = $1", [
      noteId,
    ]);
    return result.rows[0] || null;
  }

  /**
   * Get note with owner and collaborator details
   */
  async getNoteWithDetails(noteId: string): Promise<NoteWithDetails | null> {
    const noteResult = await query<NoteWithDetails>(
      `SELECT n.*, u.name as owner_name, u.email as owner_email
       FROM notes n
       JOIN users u ON n.owner_id = u.id
       WHERE n.id = $1`,
      [noteId]
    );

    if (!noteResult.rows[0]) {
      return null;
    }

    const collaboratorsResult = await query<CollaboratorWithUser>(
      `SELECT c.*, u.name as user_name, u.email as user_email
       FROM collaborators c
       JOIN users u ON c.user_id = u.id
       WHERE c.note_id = $1
       ORDER BY c.created_at ASC`,
      [noteId]
    );

    return {
      ...noteResult.rows[0],
      collaborators: collaboratorsResult.rows,
    };
  }

  /**
   * Update note content and/or title
   */
  async updateNote(
    noteId: string,
    updates: { title?: string; content?: string }
  ): Promise<Note | null> {
    const fields: string[] = [];
    const values: unknown[] = [];
    let paramCount = 1;

    if (updates.title !== undefined) {
      fields.push(`title = $${paramCount}`);
      values.push(updates.title.trim());
      paramCount++;
    }

    if (updates.content !== undefined) {
      fields.push(`content = $${paramCount}`);
      values.push(updates.content);
      paramCount++;
    }

    if (fields.length === 0) {
      return this.getNoteById(noteId);
    }

    values.push(noteId);

    const result = await query<Note>(
      `UPDATE notes SET ${fields.join(
        ", "
      )} WHERE id = $${paramCount} RETURNING *`,
      values
    );

    return result.rows[0] || null;
  }

  /**
   * Delete note by ID
   */
  async deleteNote(noteId: string): Promise<boolean> {
    const result = await query<{ id: string }>(
      "DELETE FROM notes WHERE id = $1 RETURNING id",
      [noteId]
    );
    return result.rows.length > 0;
  }

  /**
   * Get all notes accessible to a user (owned + collaborating)
   */
  async getUserNotes(userId: string): Promise<NoteWithDetails[]> {
    const result = await query<NoteWithDetails & { user_access: string }>(
      `SELECT DISTINCT n.*, u.name as owner_name, u.email as owner_email,
        CASE 
          WHEN n.owner_id = $1 THEN 'owner'
          ELSE c.access_level::text
        END as user_access
       FROM notes n
       JOIN users u ON n.owner_id = u.id
       LEFT JOIN collaborators c ON n.id = c.note_id AND c.user_id = $1
       WHERE n.owner_id = $1 OR c.user_id = $1
       ORDER BY n.updated_at DESC`,
      [userId]
    );

    // Fetch collaborators for each note
    const notesWithCollaborators = await Promise.all(
      result.rows.map(
        async (note: NoteWithDetails & { user_access: string }) => {
          const collabResult = await query<CollaboratorWithUser>(
            `SELECT c.*, u.name as user_name, u.email as user_email
           FROM collaborators c
           JOIN users u ON c.user_id = u.id
           WHERE c.note_id = $1
           ORDER BY c.created_at ASC`,
            [note.id]
          );
          return {
            ...note,
            collaborators: collabResult.rows,
          };
        }
      )
    );

    return notesWithCollaborators;
  }

  /**
   * Check if user can access a note and return access level
   */
  async checkNoteAccess(
    noteId: string,
    userId: string
  ): Promise<NoteAccessResult> {
    // Check if user is owner
    const ownerResult = await query<{ id: string }>(
      "SELECT id FROM notes WHERE id = $1 AND owner_id = $2",
      [noteId, userId]
    );

    if (ownerResult.rows.length > 0) {
      return { canAccess: true, accessLevel: "owner" };
    }

    // Check if user is collaborator
    const collabResult = await query<{ access_level: string }>(
      "SELECT access_level FROM collaborators WHERE note_id = $1 AND user_id = $2",
      [noteId, userId]
    );

    if (collabResult.rows.length > 0) {
      return {
        canAccess: true,
        accessLevel: collabResult.rows[0].access_level,
      };
    }

    return { canAccess: false, accessLevel: null };
  }

  /**
   * Check if user can edit note (owner or editor collaborator)
   */
  async canEditNote(noteId: string, userId: string): Promise<boolean> {
    const { canAccess, accessLevel } = await this.checkNoteAccess(
      noteId,
      userId
    );
    return canAccess && (accessLevel === "owner" || accessLevel === "editor");
  }

  /**
   * Check if user is note owner
   */
  async isNoteOwner(noteId: string, userId: string): Promise<boolean> {
    const result = await query<{ id: string }>(
      "SELECT id FROM notes WHERE id = $1 AND owner_id = $2",
      [noteId, userId]
    );
    return result.rows.length > 0;
  }

  /**
   * Add collaborator to note
   */
  async addCollaborator(
    noteId: string,
    userId: string,
    accessLevel: CollaboratorAccess = CollaboratorAccess.VIEWER
  ): Promise<CollaboratorWithUser | null> {
    const result = await query<CollaboratorWithUser>(
      `INSERT INTO collaborators (note_id, user_id, access_level)
       VALUES ($1, $2, $3)
       ON CONFLICT (note_id, user_id) DO UPDATE SET access_level = $3
       RETURNING *`,
      [noteId, userId, accessLevel]
    );

    if (!result.rows[0]) {
      return null;
    }

    const userResult = await query<{ user_name: string; user_email: string }>(
      "SELECT name as user_name, email as user_email FROM users WHERE id = $1",
      [userId]
    );

    return {
      ...result.rows[0],
      ...userResult.rows[0],
    };
  }

  /**
   * Remove collaborator from note
   */
  async removeCollaborator(noteId: string, userId: string): Promise<boolean> {
    const result = await query<{ id: string }>(
      "DELETE FROM collaborators WHERE note_id = $1 AND user_id = $2 RETURNING id",
      [noteId, userId]
    );
    return result.rows.length > 0;
  }

  /**
   * Get all collaborators for a note
   */
  async getCollaborators(noteId: string): Promise<CollaboratorWithUser[]> {
    const result = await query<CollaboratorWithUser>(
      `SELECT c.*, u.name as user_name, u.email as user_email
       FROM collaborators c
       JOIN users u ON c.user_id = u.id
       WHERE c.note_id = $1
       ORDER BY c.created_at ASC`,
      [noteId]
    );
    return result.rows;
  }

  /**
   * Generate a shareable public link for a note
   */
  async generateShareLink(noteId: string): Promise<string> {
    const shareToken = generateSecureToken();

    await query(
      "UPDATE notes SET share_token = $1, is_public = true WHERE id = $2",
      [shareToken, noteId]
    );

    return shareToken;
  }

  /**
   * Revoke shareable link for a note
   */
  async revokeShareLink(noteId: string): Promise<boolean> {
    const result = await query<{ id: string }>(
      "UPDATE notes SET share_token = NULL, is_public = false WHERE id = $1 RETURNING id",
      [noteId]
    );
    return result.rows.length > 0;
  }

  /**
   * Get note by share token (for public access)
   */
  async getNoteByShareToken(
    shareToken: string
  ): Promise<NoteWithDetails | null> {
    const noteResult = await query<NoteWithDetails>(
      `SELECT n.*, u.name as owner_name, u.email as owner_email
       FROM notes n
       JOIN users u ON n.owner_id = u.id
       WHERE n.share_token = $1 AND n.is_public = true`,
      [shareToken]
    );

    if (!noteResult.rows[0]) {
      return null;
    }

    return {
      ...noteResult.rows[0],
      collaborators: [],
    };
  }

  /**
   * Search notes by title and content
   */
  async searchNotes(
    userId: string,
    searchQuery: string,
    page?: number,
    limit?: number
  ): Promise<PaginatedResponse<NoteWithDetails>> {
    const {
      page: parsedPage,
      limit: parsedLimit,
      offset,
    } = parsePagination(page, limit);

    // Prepare search query for full-text search
    const searchTerms = searchQuery
      .trim()
      .split(/\s+/)
      .filter((term) => term.length > 0)
      .join(" & ");

    const likePattern = `%${searchQuery.trim()}%`;

    // Count total matching notes
    const countResult = await query<{ total: string }>(
      `SELECT COUNT(DISTINCT n.id) as total
       FROM notes n
       LEFT JOIN collaborators c ON n.id = c.note_id AND c.user_id = $1
       WHERE (n.owner_id = $1 OR c.user_id = $1)
         AND (
           to_tsvector('english', n.title) @@ to_tsquery('english', $2)
           OR to_tsvector('english', n.content) @@ to_tsquery('english', $2)
           OR n.title ILIKE $3
           OR n.content ILIKE $3
         )`,
      [userId, searchTerms || searchQuery, likePattern]
    );

    // Get matching notes with ranking
    const result = await query<NoteWithDetails & { rank: number }>(
      `SELECT DISTINCT n.*, u.name as owner_name, u.email as owner_email,
        ts_rank(
          setweight(to_tsvector('english', n.title), 'A') ||
          setweight(to_tsvector('english', n.content), 'B'),
          to_tsquery('english', $2)
        ) as rank
       FROM notes n
       JOIN users u ON n.owner_id = u.id
       LEFT JOIN collaborators c ON n.id = c.note_id AND c.user_id = $1
       WHERE (n.owner_id = $1 OR c.user_id = $1)
         AND (
           to_tsvector('english', n.title) @@ to_tsquery('english', $2)
           OR to_tsvector('english', n.content) @@ to_tsquery('english', $2)
           OR n.title ILIKE $3
           OR n.content ILIKE $3
         )
       ORDER BY rank DESC, n.updated_at DESC
       LIMIT $4 OFFSET $5`,
      [userId, searchTerms || searchQuery, likePattern, parsedLimit, offset]
    );

    const total = parseInt(countResult.rows[0].total, 10);

    return {
      data: result.rows.map((note: NoteWithDetails & { rank: number }) => ({
        ...note,
        collaborators: [] as CollaboratorWithUser[],
      })),
      total,
      page: parsedPage,
      limit: parsedLimit,
      totalPages: Math.ceil(total / parsedLimit),
    };
  }

  /**
   * Get note count for a user
   */
  async getUserNoteCount(
    userId: string
  ): Promise<{ owned: number; collaborated: number }> {
    const ownedResult = await query<{ count: string }>(
      "SELECT COUNT(*) as count FROM notes WHERE owner_id = $1",
      [userId]
    );

    const collaboratedResult = await query<{ count: string }>(
      "SELECT COUNT(*) as count FROM collaborators WHERE user_id = $1",
      [userId]
    );

    return {
      owned: parseInt(ownedResult.rows[0].count, 10),
      collaborated: parseInt(collaboratedResult.rows[0].count, 10),
    };
  }
}

export const noteService = new NoteService();
