# Collaborative Notes - Frontend

React TypeScript frontend for the real-time collaborative notes application.

## Features

- User authentication (login/register)
- Dashboard with notes list
- Real-time collaborative note editing
- Collaborator management
- Public shareable links
- Activity log viewing
- Admin panel for user management
- Responsive design

## Tech Stack

- **Framework:** React 18 with TypeScript
- **Build Tool:** Vite
- **Routing:** React Router v6
- **State Management:** Zustand
- **Real-time:** Socket.io Client
- **HTTP Client:** Axios
- **Styling:** Tailwind CSS
- **Icons:** Lucide React
- **Notifications:** React Hot Toast

## Prerequisites

- Node.js 18+
- Backend server running on port 5000

## Installation

1. Navigate to the frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Create environment file:
```bash
cp .env.example .env
```

4. Update `.env` if needed:
```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

## Running the Application

Development mode:
```bash
npm run dev
```

Build for production:
```bash
npm run build
```

Preview production build:
```bash
npm run preview
```

## Project Structure

```
frontend/
├── public/
├── src/
│   ├── components/
│   │   ├── common/          # Reusable UI components
│   │   │   ├── Button.tsx
│   │   │   ├── Input.tsx
│   │   │   ├── Modal.tsx
│   │   │   └── Loading.tsx
│   │   └── layout/          # Layout components
│   │       ├── Layout.tsx
│   │       └── Navbar.tsx
│   ├── pages/
│   │   ├── LoginPage.tsx
│   │   ├── RegisterPage.tsx
│   │   ├── DashboardPage.tsx
│   │   ├── NoteEditorPage.tsx
│   │   ├── ActivitiesPage.tsx
│   │   ├── AdminPage.tsx
│   │   ├── ProfilePage.tsx
│   │   └── SharedNotePage.tsx
│   ├── services/
│   │   ├── api.ts           # Axios API client
│   │   └── socket.ts        # Socket.io client
│   ├── stores/
│   │   ├── authStore.ts     # Authentication state
│   │   └── notesStore.ts    # Notes state
│   ├── types/
│   │   └── index.ts         # TypeScript types
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
├── .env
├── .env.example
├── index.html
├── package.json
├── tailwind.config.js
├── tsconfig.json
└── vite.config.ts
```

## Pages

### Public Pages
- `/login` - User login
- `/register` - User registration
- `/shared/:token` - Public shared note view

### Protected Pages
- `/dashboard` - Notes list with search
- `/notes/:id` - Note editor with real-time collaboration
- `/notes/new` - Create new note
- `/activities` - Activity log
- `/admin` - Admin panel (admin only)
- `/profile` - User profile settings

## Features by Page

### Dashboard
- View all owned and collaborated notes
- Search notes by title and content
- Create new notes
- Delete notes (owner only)
- See note metadata (collaborators, shared status)

### Note Editor
- Real-time collaborative editing
- See online users in the note
- Typing indicators
- Add/remove collaborators
- Generate/revoke share links
- Delete note

### Activities
- View all your activities
- Activity statistics
- Paginated activity list
- Links to related notes

### Admin Panel
- View all users
- Update user roles
- Delete users
- User statistics

### Profile
- Update display name
- Change password
- View account information

## State Management

### Auth Store (Zustand)
- User authentication state
- Login/register/logout actions
- Profile update actions
- Token persistence in localStorage

### Notes Store (Zustand)
- Notes list
- Current note being edited
- Online users in note
- Typing indicators
- Search results
- CRUD operations
- Real-time update handlers

## Real-time Features

The application uses Socket.io for real-time collaboration:

1. **Content Sync:** Changes are broadcast to all users in the note
2. **Typing Indicators:** Shows when other users are typing
3. **Presence:** Shows who is online in the note
4. **Notifications:** Alerts when users join/leave

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| VITE_API_URL | Backend API URL | http://localhost:5000/api |
| VITE_SOCKET_URL | WebSocket server URL | http://localhost:5000 |

## Styling

The application uses Tailwind CSS with a custom primary color palette. The design is responsive and works on mobile devices.

## Known Issues

- Cursor position sync is not implemented (optional feature)
- Rich text editing not supported (plain text only)

## License

ISC
