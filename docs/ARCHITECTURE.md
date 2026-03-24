# Architecture Overview

## Frontend

The frontend uses Next.js App Router and is organized around:

- `app/` for routes
- `components/` for reusable UI
- `lib/` for API helpers and client utilities
- `types/` for shared frontend TypeScript types

## Backend

The backend uses Express and is organized around:

- `config/` for MongoDB connection setup
- `controllers/` for route handlers
- `middleware/` for auth and error handling
- `models/` for Mongoose schemas
- `routes/` for API route registration
- `utils/` for shared helpers and validators

## Data Model

- `User`
- `Profile`
- `Like`

`Like` uses a compound unique index on `userId` and `likedUserId` to prevent duplicates.
