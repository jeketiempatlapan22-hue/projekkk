# RealTime48 Streaming Platform

## Overview

pnpm workspace monorepo using TypeScript. Full-stack streaming platform with admin panel, moderator panel, live chat, and token-based access control.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Frontend**: React + Vite + Tailwind CSS + Wouter (routing)
- **Real-time**: WebSocket (ws library)
- **Build**: esbuild (CJS bundle)

## Structure

```text
artifacts-monorepo/
├── artifacts/
│   ├── api-server/         # Express API server (port 8080)
│   └── realtime48/         # React frontend (main website at /)
├── lib/
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
├── scripts/
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── tsconfig.json
└── package.json
```

## Database Schema (14 tables)

- **playlists** - Stream playlists with name, description, active status
- **stream_links** - Video sources per playlist (M3U8/HLS, Cloudflare Stream, slug URL, YouTube)
- **tokens** - Access tokens with code, duration type, public/individual, device binding, expiry, block status
- **shows** - Show definitions with name, accessDate, accessTime, replayDate, replayLink, isActive
- **show_links** - Show streaming links: type ('utama'|'cadangan2'), url, isReusable, usedAt (nullable timestamp); non-reusable links deleted on consume
- **chat_messages** - Live chat messages with username, content
- **chat_pins** - Pinned chat messages (references chat_messages, cascade delete)
- **blocked_chat_users** - Blocked chat users by username
- **moderators** - Moderator accounts (username + scrypt-hashed password)
- **chat_moderators** - Chat moderator assignments (controls viewer chat mod permissions)
- **settings** - Key-value app settings
- **admin_sessions** - Admin auth sessions (DB-persisted, survives restarts)
- **moderator_sessions** - Moderator auth sessions (DB-persisted)
- **user_sessions** - Viewer/token user sessions

## Frontend Routes

- `/` - Player page (token entry, video player, live chat)
- `/panel/login` - Admin login
- `/panel` - Admin dashboard (playlists, tokens, moderators, chat management)
- `/mod/login` - Moderator login
- `/mod` - Moderator dashboard (limited token creation, chat moderation)

## API Endpoints (mounted at /api)

### Auth
- `POST /api/admin/login` - Admin login (env vars: ADMIN_USERNAME, ADMIN_PASSWORD)
- `POST /api/admin/logout` - Admin logout (clears DB session)
- `POST /api/mod/login` - Moderator login (DB credentials, scrypt hash)
- `POST /api/mod/logout` - Moderator logout (clears DB session)

### Playlists
- `GET/POST /api/playlists` - List/create playlists
- `GET/PUT/DELETE /api/playlists/:id` - Individual playlist CRUD
- `GET/POST /api/playlists/:id/links` - Stream links per playlist
- `DELETE /api/playlists/:playlistId/links/:linkId` - Delete stream link

### Tokens
- `GET/POST /api/tokens` - List/create tokens (admin)
- `DELETE /api/tokens/:id` - Delete token
- `PATCH /api/tokens/:id/block` - Block/unblock token
- `PATCH /api/tokens/:id/reset` - Reset device binding
- `GET/POST /api/mod/tokens` - Moderator token management
- `DELETE /api/mod/tokens/:id` - Moderator delete own token

### Access
- `POST /api/access/validate` - Validate token + bind device
- `POST /api/access/release` - Release device binding

### Chat
- `GET/POST /api/chat/messages` - Get/send messages
- `DELETE /api/chat/messages/:id` - Delete message
- `PATCH /api/chat/messages/:id/pin` - Pin/unpin message
- `POST /api/chat/block` - Block user
- `DELETE /api/chat/block/:deviceId` - Unblock user
- `GET /api/chat/blocked` - List blocked users
- `GET /api/chat/state` - Chat state (pinned message, blocked list)
- WebSocket at `/ws` for real-time broadcast

### Moderators
- `GET/POST /api/moderators` - List/create moderators
- `DELETE /api/moderators/:id` - Delete moderator
- `GET/POST /api/chat/moderators` - Chat moderator assignments

### Shows
- `GET/POST /api/shows` - List/create shows (admin)
- `PUT/DELETE /api/shows/:id` - Update/delete show (admin)
- `GET/POST /api/shows/:id/links` - List/add show links (admin)
- `DELETE /api/show-links/:id` - Delete show link (admin)
- `GET /api/shows/active` - Get active show with unused links (admin/mod)
- `POST /api/shows/:id/consume-links` - Mark links used, delete non-reusable (admin/mod)

### Player
- `GET /api/player/playlist` - Get active playlist for viewers
- `GET /api/player/links/:playlistId` - Get stream links for viewers

## Key Features

- **Token System**: 1-token-1-device enforcement; public tokens allow unlimited devices; session-based auto-release on browser unload
- **Chat**: Auto-resets at 00:00 WIB (UTC+7); WebSocket broadcast for real-time updates; pin/unpin/block/delete
- **Auth**: Admin via env vars, moderators via DB with scrypt password hashing
- **Video**: Supports M3U8/HLS, Cloudflare Stream, slug URL, YouTube formats
- **Show System**: Create shows with access dates, streaming links (utama/cadangan2), one-time-use link consumption, formatted message copy for distribution
- **Theme**: Dark blue-black with cyan accents (admin), purple accents (moderator)

## Environment Variables

- `ADMIN_USERNAME` - Admin login username (default: admin)
- `ADMIN_PASSWORD` - Admin login password (default: admin123)
- `DATABASE_URL` - PostgreSQL connection string (auto-provided by Replit)
- `PORT` - Server port (auto-assigned per artifact)

## Development

- `pnpm run build` — typecheck + build all packages
- `pnpm run typecheck` — tsc --build --emitDeclarationOnly
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API client from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push schema to database
- Vite dev server proxies `/api` and `/ws` requests to API server on port 8080

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` which sets `composite: true`. The root `tsconfig.json` lists all packages as project references. Always typecheck from the root.
