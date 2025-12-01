# Collaborative Notes API - Backend

A production-quality Node.js/TypeScript backend for a real-time collaborative notes application.

## Features

- User authentication with JWT
- Role-based access control (Admin, Editor, Viewer)
- CRUD operations for notes
- Real-time collaboration using WebSockets (Socket.io)
- Collaborator management
- Shareable read-only links
- Activity logging
- Full-text search
- Admin panel for user management

## Tech Stack

- **Runtime:** Node.js
- **Language:** TypeScript
- **Framework:** Express.js
- **Database:** PostgreSQL
- **Real-time:** Socket.io
- **Authentication:** JWT (jsonwebtoken)
- **Password Hashing:** bcryptjs
- **Security:** Helmet, CORS, Rate Limiting

## Prerequisites

- Node.js 18+
- PostgreSQL 14+
- npm or yarn

## Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd collaborative-notes/backend
```

2. Install dependencies:
```bash
npm install
```

3. Create environment file:
```bash
cp .env.example .env
```

4. Update `.env` with your configuration:
```env
PORT=5000
NODE_ENV=development

DB_HOST=localhost
DB_PORT=5432
DB_NAME=collaborative_notes
DB_USER=postgres
DB_PASSWORD=your_password

JWT_SECRET=your-secure-secret-key-min-32-chars
JWT_EXPIRES_IN=7d

FRONTEND_URL=http://localhost:3000
```

5. Create the database:
```bash
createdb collaborative_notes
```

6. Initialize the database schema:
```bash
npm run db:init
```

## Running the Server

Development mode with hot reload:
```bash
npm run dev
```

Production build:
```bash
npm run build
npm start
```

## Database Schema

```
+------------------+       +------------------+       +------------------+
|      users       |       |      notes       |       |  collaborators   |
+------------------+       +------------------+       +------------------+
| id (UUID) PK     |       | id (UUID) PK     |       | id (UUID) PK     |
| email (unique)   |       | title            |       | note_id (FK)     |
| password         |       | content          |       | user_id (FK)     |
| name             |<------| owner_id (FK)    |------>| access_level     |
| role (enum)      |       | share_token      |       | created_at       |
| created_at       |       | is_public        |       +------------------+
| updated_at       |       | created_at       |
+------------------+       | updated_at       |
        |                  +------------------+
        |                          |
        v                          v
+------------------+
|  activity_logs   |
+------------------+
| id (UUID) PK     |
| user_id (FK)     |
| action (enum)    |
| note_id (FK)     |
| metadata (JSONB) |
| created_at       |
+------------------+

Enums:
- user_role: admin, editor, viewer
- collaborator_access: editor, viewer
- activity_action: created_note, edited_note, deleted_note,
                   added_collaborator, removed_collaborator,
                   viewed_note, generated_share_link
```

## API Documentation

### Authentication

#### Register
```
POST /api/auth/register
Body: { email, password, name }
Response: { user, token }
```

#### Login
```
POST /api/auth/login
Body: { email, password }
Response: { user, token }
```

#### Get Profile
```
GET /api/auth/profile
Headers: Authorization: Bearer <token>
Response: { user }
```

#### Update Profile
```
PUT /api/auth/profile
Headers: Authorization: Bearer <token>
Body: { name }
Response: { user }
```

#### Change Password
```
PUT /api/auth/change-password
Headers: Authorization: Bearer <token>
Body: { currentPassword, newPassword }
Response: { message }
```

### Notes

#### Get All Notes
```
GET /api/notes
Headers: Authorization: Bearer <token>
Response: [ notes ]
```

#### Create Note
```
POST /api/notes
Headers: Authorization: Bearer <token>
Body: { title?, content? }
Response: { note }
```

#### Get Note
```
GET /api/notes/:id
Headers: Authorization: Bearer <token>
Response: { note, userAccess }
```

#### Update Note
```
PUT /api/notes/:id
Headers: Authorization: Bearer <token>
Body: { title?, content? }
Response: { note }
```

#### Delete Note
```
DELETE /api/notes/:id
Headers: Authorization: Bearer <token>
Response: { message }
```

#### Search Notes
```
GET /api/notes/search?query=<search>&page=1&limit=20
Headers: Authorization: Bearer <token>
Response: { data, total, page, limit, totalPages }
```

### Collaborators

#### Add Collaborator
```
POST /api/notes/:id/collaborators
Headers: Authorization: Bearer <token>
Body: { email, access_level? }
Response: { collaborator }
```

#### Remove Collaborator
```
DELETE /api/notes/:id/collaborators/:collaboratorId
Headers: Authorization: Bearer <token>
Response: { message }
```

### Share Links

#### Generate Share Link
```
POST /api/notes/:id/share
Headers: Authorization: Bearer <token>
Response: { shareToken, shareUrl }
```

#### Revoke Share Link
```
DELETE /api/notes/:id/share
Headers: Authorization: Bearer <token>
Response: { message }
```

#### Get Shared Note (Public)
```
GET /api/notes/shared/:token
Response: { note }
```

### Activities

#### Get User Activities
```
GET /api/activities?page=1&limit=20
Headers: Authorization: Bearer <token>
Response: { data, total, page, limit, totalPages }
```

#### Get Recent Activities
```
GET /api/activities/recent?limit=10
Headers: Authorization: Bearer <token>
Response: [ activities ]
```

#### Get Note Activities
```
GET /api/activities/note/:noteId?page=1&limit=20
Headers: Authorization: Bearer <token>
Response: { data, total, page, limit, totalPages }
```

### Admin (Admin role required)

#### Get All Users
```
GET /api/admin/users
Headers: Authorization: Bearer <token>
Response: [ users ]
```

#### Update User Role
```
PUT /api/admin/users/:userId/role
Headers: Authorization: Bearer <token>
Body: { role }
Response: { user }
```

#### Delete User
```
DELETE /api/admin/users/:userId
Headers: Authorization: Bearer <token>
Response: { message }
```

## WebSocket Events

### Client to Server

| Event | Payload | Description |
|-------|---------|-------------|
| `join_note` | `noteId` | Join a note editing room |
| `leave_note` | `noteId` | Leave a note editing room |
| `note_update` | `{ noteId, content }` | Update note content |
| `title_update` | `{ noteId, title }` | Update note title |
| `typing_start` | `noteId` | User started typing |
| `typing_stop` | `noteId` | User stopped typing |
| `cursor_move` | `{ noteId, position }` | Cursor position changed |

### Server to Client

| Event | Payload | Description |
|-------|---------|-------------|
| `online_users` | `[ users ]` | List of online users in room |
| `user_joined` | `{ id, name, email }` | User joined the room |
| `user_left` | `{ id, socketId }` | User left the room |
| `note_update` | `{ content, userId, timestamp }` | Note content updated |
| `title_update` | `{ title, userId, timestamp }` | Note title updated |
| `typing_start` | `{ userId, email }` | User is typing |
| `typing_stop` | `{ userId }` | User stopped typing |
| `note_deleted` | `{ noteId }` | Note was deleted |
| `error` | `{ message }` | Error occurred |

## Project Structure

```
backend/
├── src/
│   ├── config/
│   │   ├── database.ts      # PostgreSQL connection
│   │   └── env.ts           # Environment configuration
│   ├── controllers/
│   │   ├── authController.ts
│   │   ├── noteController.ts
│   │   ├── activityController.ts
│   │   └── adminController.ts
│   ├── database/
│   │   └── init.ts          # Database initialization
│   ├── middleware/
│   │   ├── auth.ts          # JWT authentication
│   │   ├── validation.ts    # Input validation
│   │   └── errorHandler.ts  # Error handling
│   ├── routes/
│   │   ├── index.ts
│   │   ├── authRoutes.ts
│   │   ├── noteRoutes.ts
│   │   ├── activityRoutes.ts
│   │   └── adminRoutes.ts
│   ├── services/
│   │   ├── userService.ts
│   │   ├── noteService.ts
│   │   └── activityService.ts
│   ├── socket/
│   │   └── index.ts         # WebSocket handlers
│   ├── types/
│   │   └── index.ts         # TypeScript types
│   ├── utils/
│   │   └── helpers.ts       # Utility functions
│   └── index.ts             # Application entry point
├── .env.example
├── .gitignore
├── package.json
├── tsconfig.json
└── README.md
```

## Default Credentials

After running `npm run db:init`:

- Email: `admin@example.com`
- Password: `admin123`
- Role: Admin

## Known Issues

- Full-text search requires PostgreSQL 9.4+ with English text configuration
- WebSocket reconnection may cause brief duplicates in online users list

## Assumptions and Trade-offs

1. **Last-write-wins**: For simplicity, concurrent edits use last-write-wins strategy instead of CRDT
2. **Plain text content**: Notes store plain text; rich text would require additional parsing
3. **In-memory presence**: Online user tracking is in-memory; would need Redis for multi-instance
4. **Activity log retention**: Logs are kept indefinitely; add cleanup job for production

## License

ISC