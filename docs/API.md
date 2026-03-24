# API Reference

## Base URLs

- Local backend: `http://localhost:5001`
- Docker backend: `http://localhost:5002`

## Authentication

### POST `/api/auth/signup`

Create a user account.

Request body:

```json
{
  "email": "user@example.com",
  "password": "securepassword"
}
```

### POST `/api/auth/login`

Authenticate and receive a JWT.

Request body:

```json
{
  "email": "user@example.com",
  "password": "securepassword"
}
```

## Profiles

### GET `/api/profiles`

Optional query parameters:

- `district`
- `role`
- `skills`
- `userId`

### GET `/api/profiles/:id`

Get a single profile by profile id.

### POST `/api/profiles`

Create or update the authenticated user's profile.

Requires `Authorization: Bearer <token>`.

### PUT `/api/profiles`

Update the authenticated user's existing profile.

Requires `Authorization: Bearer <token>`.

## Likes

### POST `/api/likes`

Like a user profile.

Request body:

```json
{
  "likedUserId": "mongodb-user-id"
}
```

Requires `Authorization: Bearer <token>`.

### GET `/api/likes/mine`

List profiles liked by the authenticated user.

Requires `Authorization: Bearer <token>`.
