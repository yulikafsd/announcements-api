# Announcements Board REST API

REST API for an announcements board featuring JWT authentication, role/ownership authorization, input validation, and OpenAPI/Swagger documentation.

## Overview

A pure JSON REST API without server-side HTML rendering, designed to serve frontend applications (React, mobile clients, etc.) via HTTP requests.

- **Public access:** Anyone can browse the paginated list of announcements, filter/search, and view individual announcement details.
- **Authenticated access:** Registered users can create new announcements, update or delete only their own announcements, view their profile, and log out.
- **Authentication:** JWT-based with `accessToken` (15 minutes) and `refreshToken` (7 days) stored in the database, including refresh token rotation.

## Tech Stack

| Technology                     | Description                                |
| ------------------------------ | ------------------------------------------ |
| Node.js                        | Runtime environment                        |
| TypeScript                     | Static typing                              |
| Express 5                      | Web framework                              |
| Prisma ORM                     | Database ORM (PostgreSQL)                  |
| Zod                            | Request body, params, and query validation |
| bcrypt                         | Password hashing                           |
| jsonwebtoken                   | JWT signing and verification               |
| @asteasolutions/zod-to-openapi | OpenAPI 3.0 specification generator        |
| swagger-ui-express             | Interactive Swagger UI                     |
| dotenv                         | Environment variable management            |

## Installation & Setup

1. Install dependencies:

```bash
npm install
```

2. Create an environment configuration file:

```bash
cp .env.example .env
```

3. Configure `.env`:

```env
DATABASE_URL=postgresql://postgres:password@localhost:5432/announcements?schema=public
JWT_SECRET=your-secret-key-at-least-256-bits-long
```

4. Apply database migrations:

```bash
npm run prisma:migrate
```

5. Start the development server:

```bash
npm run dev
```

## API Endpoints

### Auth

| Method | Endpoint         | Description                                   | Auth |
| ------ | ---------------- | --------------------------------------------- | ---- |
| `POST` | `/auth/register` | Register a new user and issue token pair      | No   |
| `POST` | `/auth/login`    | Authenticate user and issue token pair        | No   |
| `POST` | `/auth/refresh`  | Rotate refresh token and issue new token pair | No   |
| `POST` | `/auth/logout`   | Revoke user refresh tokens (`204 No Content`) | Yes  |
| `GET`  | `/auth/me`       | Get current authenticated user profile        | Yes  |

### Announcements

| Method   | Endpoint             | Description                                            | Auth |
| -------- | -------------------- | ------------------------------------------------------ | ---- |
| `GET`    | `/announcements`     | Get paginated, filtered, and sorted announcements      | No   |
| `GET`    | `/announcements/:id` | Get a single announcement with author details          | No   |
| `POST`   | `/announcements`     | Create a new announcement                              | Yes  |
| `PATCH`  | `/announcements/:id` | Partially update own announcement (owner only)         | Yes  |
| `DELETE` | `/announcements/:id` | Delete own announcement (owner only, `204 No Content`) | Yes  |

## Validation & Query Parameters

### `GET /announcements`

| Parameter  | Type  | Description                                 |
| ---------- | ----- | ------------------------------------------- |
| `page`     | query | Positive integer (default: `1`)             |
| `perPage`  | query | Positive integer, max `100` (default: `10`) |
| `category` | query | Filter announcements by category            |
| `search`   | query | Case-insensitive substring search in title  |
| `sort`     | query | `newest` (default) or `oldest`              |

### `POST /auth/register`

| Field      | Rules                                  |
| ---------- | -------------------------------------- |
| `username` | string, required, 3–30 characters      |
| `email`    | string, required, valid email format   |
| `password` | string, required, minimum 6 characters |
| `name`     | string, required, minimum 2 characters |

### `POST /announcements`

| Field         | Rules                                                       |
| ------------- | ----------------------------------------------------------- |
| `title`       | string, required, 5–50 characters                           |
| `description` | string, required, 10–2000 characters                        |
| `price`       | number, required, greater than 0 (`> 0`)                    |
| `category`    | string, required, one of: `sale`, `service`, `job`, `other` |

`PATCH /announcements/:id` uses the same validation rules with all fields optional, requiring at least one field in the request body (empty `{}` is rejected).

## Project Structure

```text
├── prisma/
│   ├── migrations/
│   ├── client.ts
│   └── schema.prisma
├── src/
│   ├── controllers/
│   │   ├── announcements.controller.ts
│   │   └── auth.controller.ts
│   ├── middleware/
│   │   ├── authenticate.ts
│   │   └── validate.ts
│   ├── routes/
│   │   ├── announcements.routes.ts
│   │   └── auth.routes.ts
│   ├── validators/
│   │   ├── announcements.validator.ts
│   │   └── auth.validator.ts
│   └── openapi.ts
├── app.ts
├── .env.example
├── .gitignore
├── package.json
├── prisma.config.ts
├── README.md
└── tsconfig.json
```

## Available Scripts

| Command                   | Description                        |
| ------------------------- | ---------------------------------- |
| `npm run dev`             | Start server in watch mode         |
| `npm start`               | Start server in production mode    |
| `npm run prisma:migrate`  | Create and apply Prisma migrations |
| `npm run prisma:generate` | Generate Prisma Client             |

## API Documentation

Interactive Swagger UI is available at: `http://localhost:3000/api-docs`

## Database Schema

Three relational models in `prisma/schema.prisma`:

- **`User`** — `id`, `username` (unique), `email` (unique), `password` (bcrypt hash), `name`, `createdAt`, relations to `RefreshToken` and `Announcement`
- **`RefreshToken`** — `id`, `token` (unique), `userId`, `createdAt`
- **`Announcement`** — `id`, `title`, `description`, `price`, `category`, `userId`, `createdAt`, `updatedAt`

## License

ISC
