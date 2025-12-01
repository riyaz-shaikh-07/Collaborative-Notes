import { Server as HttpServer } from "http";
import { Server, Socket } from "socket.io";
import { verifyToken } from "../middleware/auth";
import { noteService } from "../services/noteService";
import { activityService } from "../services/activityService";
import { config } from "../config/env";
import { SocketEvents, OnlineUser, ActivityAction, JWTPayload } from "../types";

/**
 * Extended Socket interface with authenticated user
 */
interface AuthenticatedSocket extends Socket {
  user?: JWTPayload;
}

/**
 * Track online users per note room
 * Map<noteId, Map<socketId, OnlineUser>>
 */
const noteRooms: Map<string, Map<string, OnlineUser>> = new Map();

/**
 * Initialize Socket.io server with authentication and event handlers
 */
export function initializeSocketServer(httpServer: HttpServer): Server {
  const io = new Server(httpServer, {
    cors: {
      origin: config.cors.frontendUrl,
      methods: ["GET", "POST"],
      credentials: true,
    },
    pingTimeout: 60000,
    pingInterval: 25000,
  });

  // Authentication middleware
  io.use(async (socket: AuthenticatedSocket, next) => {
    try {
      const token =
        socket.handshake.auth.token ||
        socket.handshake.headers.authorization?.replace("Bearer ", "");

      if (!token) {
        return next(new Error("Authentication required"));
      }

      const decoded = verifyToken(token);

      if (!decoded) {
        return next(new Error("Invalid or expired token"));
      }

      socket.user = decoded;
      next();
    } catch (error) {
      next(new Error("Authentication failed"));
    }
  });

  // Connection handler
  io.on("connection", (socket: AuthenticatedSocket) => {
    console.log(
      `[Socket] User connected: ${socket.user?.email} (${socket.id})`
    );

    // Join note room
    socket.on(SocketEvents.JOIN_NOTE, async (noteId: string) => {
      try {
        if (!socket.user) {
          socket.emit(SocketEvents.ERROR, { message: "Not authenticated" });
          return;
        }

        // Verify access to note
        const { canAccess } = await noteService.checkNoteAccess(
          noteId,
          socket.user.userId
        );

        if (!canAccess) {
          socket.emit(SocketEvents.ERROR, {
            message: "Access denied to this note",
          });
          return;
        }

        // Leave any previous rooms (except socket's own room)
        socket.rooms.forEach((room) => {
          if (room !== socket.id) {
            socket.leave(room);
            removeUserFromRoom(room, socket.id);
          }
        });

        // Join the note room
        socket.join(noteId);

        // Initialize room if needed
        if (!noteRooms.has(noteId)) {
          noteRooms.set(noteId, new Map());
        }

        // Add user to room tracking
        const onlineUser: OnlineUser = {
          id: socket.user.userId,
          name: socket.user.email.split("@")[0],
          email: socket.user.email,
          socketId: socket.id,
        };

        noteRooms.get(noteId)!.set(socket.id, onlineUser);

        // Notify others in the room
        socket.to(noteId).emit(SocketEvents.USER_JOINED, onlineUser);

        // Send current online users to the joining user
        const onlineUsers = Array.from(noteRooms.get(noteId)!.values());
        socket.emit(SocketEvents.ONLINE_USERS, onlineUsers);

        console.log(
          `[Socket] User ${socket.user.email} joined note: ${noteId}`
        );
      } catch (error) {
        console.error("[Socket] Join note error:", error);
        socket.emit(SocketEvents.ERROR, { message: "Failed to join note" });
      }
    });

    // Leave note room
    socket.on(SocketEvents.LEAVE_NOTE, (noteId: string) => {
      if (!socket.user) return;

      socket.leave(noteId);
      removeUserFromRoom(noteId, socket.id);

      // Notify others
      socket.to(noteId).emit(SocketEvents.USER_LEFT, {
        id: socket.user.userId,
        socketId: socket.id,
      });

      console.log(`[Socket] User ${socket.user.email} left note: ${noteId}`);
    });

    // Handle note content updates
    socket.on(
      SocketEvents.NOTE_UPDATE,
      async (data: { noteId: string; content: string }) => {
        try {
          if (!socket.user) return;

          const { noteId, content } = data;

          // Verify edit permission
          const canEdit = await noteService.canEditNote(
            noteId,
            socket.user.userId
          );

          if (!canEdit) {
            socket.emit(SocketEvents.ERROR, {
              message: "You do not have permission to edit this note",
            });
            return;
          }

          // Update the note in database
          await noteService.updateNote(noteId, { content });

          // Log activity
          await activityService.logActivity(
            socket.user.userId,
            ActivityAction.EDITED_NOTE,
            noteId
          );

          // Broadcast to all other users in the room
          socket.to(noteId).emit(SocketEvents.NOTE_UPDATE, {
            content,
            userId: socket.user.userId,
            timestamp: new Date().toISOString(),
          });
        } catch (error) {
          console.error("[Socket] Note update error:", error);
          socket.emit(SocketEvents.ERROR, { message: "Failed to update note" });
        }
      }
    );

    // Handle title updates
    socket.on(
      SocketEvents.TITLE_UPDATE,
      async (data: { noteId: string; title: string }) => {
        try {
          if (!socket.user) return;

          const { noteId, title } = data;

          // Verify edit permission
          const canEdit = await noteService.canEditNote(
            noteId,
            socket.user.userId
          );

          if (!canEdit) {
            socket.emit(SocketEvents.ERROR, {
              message: "You do not have permission to edit this note",
            });
            return;
          }

          // Update the title in database
          await noteService.updateNote(noteId, { title });

          // Broadcast to all other users in the room
          socket.to(noteId).emit(SocketEvents.TITLE_UPDATE, {
            title,
            userId: socket.user.userId,
            timestamp: new Date().toISOString(),
          });
        } catch (error) {
          console.error("[Socket] Title update error:", error);
          socket.emit(SocketEvents.ERROR, {
            message: "Failed to update title",
          });
        }
      }
    );

    // Handle typing indicator start
    socket.on(SocketEvents.TYPING_START, (noteId: string) => {
      if (!socket.user) return;

      socket.to(noteId).emit(SocketEvents.TYPING_START, {
        userId: socket.user.userId,
        email: socket.user.email,
      });
    });

    // Handle typing indicator stop
    socket.on(SocketEvents.TYPING_STOP, (noteId: string) => {
      if (!socket.user) return;

      socket.to(noteId).emit(SocketEvents.TYPING_STOP, {
        userId: socket.user.userId,
      });
    });

    // Handle cursor movement (presence feature)
    socket.on(
      SocketEvents.CURSOR_MOVE,
      (data: { noteId: string; position: number }) => {
        if (!socket.user) return;

        socket.to(data.noteId).emit(SocketEvents.CURSOR_MOVE, {
          userId: socket.user.userId,
          email: socket.user.email,
          position: data.position,
        });
      }
    );

    // Handle note deletion notification
    socket.on(SocketEvents.NOTE_DELETED, (noteId: string) => {
      // Notify all users in the room
      io.to(noteId).emit(SocketEvents.NOTE_DELETED, { noteId });

      // Clean up the room
      noteRooms.delete(noteId);
    });

    // Handle collaborator added notification
    socket.on(
      SocketEvents.COLLABORATOR_ADDED,
      (data: { noteId: string; collaborator: unknown }) => {
        socket
          .to(data.noteId)
          .emit(SocketEvents.COLLABORATOR_ADDED, data.collaborator);
      }
    );

    // Handle collaborator removed notification
    socket.on(
      SocketEvents.COLLABORATOR_REMOVED,
      (data: { noteId: string; collaboratorId: string }) => {
        socket
          .to(data.noteId)
          .emit(SocketEvents.COLLABORATOR_REMOVED, data.collaboratorId);
      }
    );

    // Handle disconnection
    socket.on("disconnect", () => {
      if (!socket.user) return;

      console.log(
        `[Socket] User disconnected: ${socket.user.email} (${socket.id})`
      );

      // Remove user from all rooms
      noteRooms.forEach((users, noteId) => {
        if (users.has(socket.id)) {
          users.delete(socket.id);

          // Notify others in the room
          socket.to(noteId).emit(SocketEvents.USER_LEFT, {
            id: socket.user!.userId,
            socketId: socket.id,
          });

          // Clean up empty rooms
          if (users.size === 0) {
            noteRooms.delete(noteId);
          }
        }
      });
    });
  });

  console.log("[Socket] Socket.io server initialized");

  return io;
}

/**
 * Remove user from room tracking
 */
function removeUserFromRoom(noteId: string, socketId: string): void {
  const room = noteRooms.get(noteId);
  if (room) {
    room.delete(socketId);
    if (room.size === 0) {
      noteRooms.delete(noteId);
    }
  }
}

/**
 * Get online users in a specific note room
 */
export function getOnlineUsersInNote(noteId: string): OnlineUser[] {
  const room = noteRooms.get(noteId);
  return room ? Array.from(room.values()) : [];
}

/**
 * Check if a specific user is online
 */
export function isUserOnline(userId: string): boolean {
  for (const room of noteRooms.values()) {
    for (const user of room.values()) {
      if (user.id === userId) return true;
    }
  }
  return false;
}

/**
 * Get total number of online users
 */
export function getTotalOnlineUsers(): number {
  const uniqueUsers = new Set<string>();
  for (const room of noteRooms.values()) {
    for (const user of room.values()) {
      uniqueUsers.add(user.id);
    }
  }
  return uniqueUsers.size;
}
