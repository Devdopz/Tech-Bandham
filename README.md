# TechBandham

TechBandham is an open-source full-stack matrimony platform for tech professionals in Kerala.

It is built to keep matchmaking simple and respectful: create a profile, browse by district and professional background, and express interest without noise.

## Highlights

- Next.js App Router frontend with TypeScript and Tailwind CSS
- Express + MongoDB backend with Mongoose
- JWT-based authentication
- Profile browsing with district, role, and skills filters
- Like system with duplicate-like protection and mutual-like detection
- Local Docker setup for MongoDB and the full app stack

## Tech Stack

- Frontend: Next.js, React, TypeScript, Tailwind CSS
- Backend: Node.js, Express
- Database: MongoDB, Mongoose
- Auth: JWT, bcryptjs
- Tooling: Docker Compose, ESLint

## Repository Structure

```text
.
|-- backend/
|   |-- src/
|   |-- Dockerfile
|   `-- .env.example
|-- frontend/
|   |-- app/
|   |-- components/
|   |-- lib/
|   |-- types/
|   |-- Dockerfile
|   `-- .env.example
|-- .github/
|-- docker-compose.yml
`-- package.json
```

## Getting Started

### Prerequisites

- Node.js 22+
- npm 10+
- MongoDB locally, or Docker Desktop

### Local Development

1. Install root dependencies:
   - `npm install`
2. Install backend dependencies:
   - `cd backend && npm install`
3. Install frontend dependencies:
   - `cd ../frontend && npm install`
4. Configure environment files:
   - Copy `backend/.env.example` to `backend/.env`
   - Copy `frontend/.env.example` to `frontend/.env.local`
5. Start the app:
   - From repo root run `npm run dev`

### Default Local URLs

- Frontend: `http://localhost:3000`
- Backend: `http://localhost:5001`
- Backend health: `http://localhost:5001/api/health`

## Docker

### Full Stack

- Start: `npm run docker:up`
- Stop: `npm run docker:down`
- Logs: `npm run docker:logs`

### Docker URLs

- Frontend: `http://localhost:3002`
- Backend: `http://localhost:5002`
- Backend health: `http://localhost:5002/api/health`
- MongoDB: `mongodb://127.0.0.1:27018/techbandham`

## Environment Variables

### Backend

See [backend/.env.example](backend/.env.example)

- `PORT`
- `MONGODB_URI`
- `JWT_SECRET`
- `JWT_EXPIRES_IN`
- `CLIENT_URL`

### Frontend

See [frontend/.env.example](frontend/.env.example)

- `NEXT_PUBLIC_API_BASE_URL`

## Scripts

### Root

- `npm run dev`
- `npm run build`
- `npm run lint`
- `npm run docker:build`
- `npm run docker:up`
- `npm run docker:down`
- `npm run docker:logs`

### Backend

- `npm run dev --prefix backend`
- `npm run start --prefix backend`

### Frontend

- `npm run dev --prefix frontend`
- `npm run build --prefix frontend`
- `npm run start --prefix frontend`

## API Overview

### Auth

- `POST /api/auth/signup`
- `POST /api/auth/login`

### Profiles

- `GET /api/profiles`
- `GET /api/profiles/:id`
- `POST /api/profiles`
- `PUT /api/profiles`

### Likes

- `POST /api/likes`
- `GET /api/likes/mine`

For more detail, see [docs/API.md](docs/API.md).

## Security Notes

- Do not commit `.env` files or real secrets
- Replace the example JWT secret before any real deployment
- Review [SECURITY.md](SECURITY.md) before public hosting

## Community

- Contribution guide: [CONTRIBUTING.md](CONTRIBUTING.md)
- Code of conduct: [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)
- Security policy: [SECURITY.md](SECURITY.md)

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE).
