# Product Requirements Document — NestJS SOLID Starter Kit

## Overview

This starter kit is a production-ready NestJS boilerplate that implements a User Management REST API with strict adherence to SOLID principles, clean architecture patterns, and containerized deployment. It is the NestJS equivalent of a Laravel SOLID boilerplate — same principles, idiomatic NestJS implementation.

---

## Goals

- Provide a reference architecture for building maintainable NestJS services.
- Enforce SOLID principles by making anti-patterns structurally difficult.
- Demonstrate the NestJS equivalent of Laravel patterns: thin controllers, service layer, repository pattern, form requests, policies, queued jobs.
- Be fully containerized and ready to run with a single `docker compose up`.

---

## Non-Goals

- This is not a full-featured user management product.
- This does not include a frontend.
- This does not include email infrastructure — stubs are provided (queue processors log to console).

---

## Feature Scope

### User Registration — POST /api/users

**Purpose:** Create a new user account.

**Request body:**
```json
{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "password": "securepassword"
}
```

**Validation rules:**
- `email`: required, valid email format, unique in the database
- `password`: required, minimum 8 characters
- `name`: required, 3–50 characters

**Behavior:**
1. The ValidationPipe validates the body using `CreateUserDto`.
2. The controller converts the DTO to `CreateUserData` via `fromRequest()`.
3. `CreateUserAction.execute()` delegates to the repository for persistence.
4. Two async jobs are enqueued: `WelcomeUserMail` and `AdminNewUserMail`.
5. The HTTP response returns immediately — email dispatch is non-blocking.

**Success response:** HTTP 201 with `UserResource` (no password field).

**Error responses:**
- HTTP 400: Validation failure (from global ValidationPipe)
- HTTP 409: Email already exists (from `DuplicateEmailException` via `DomainExceptionFilter`)

---

### List Users — GET /api/users

**Purpose:** Retrieve a paginated list of active users.

**Authentication:** Required (JWT Bearer token).

**Query parameters:**
| Parameter  | Type    | Default      | Description                           |
|------------|---------|--------------|---------------------------------------|
| search     | string  | —            | Search by name or email (LIKE query)  |
| page       | integer | 1            | Page number                           |
| perPage    | integer | 15           | Items per page                        |
| sortBy     | string  | `created_at` | Field to sort by (name, email, created_at) |
| sortOrder  | string  | `DESC`       | ASC or DESC                           |

**Behavior:**
1. JwtAuthGuard validates the token and populates `req.user`.
2. `UserService.getActiveUsers()` queries via the repository.
3. Each user in the response includes `can_edit` resolved by `UserPolicy.canEdit()`.
4. Response is wrapped in a pagination envelope.

**Authorization rules (can_edit):**
- Admin → can edit anyone
- Manager → can edit users with `role=user` only
- User → can only edit themselves

**Success response:** HTTP 200 with paginated `UserResource` list.

---

## Technical Requirements

### Containerization
- All services run in Docker containers.
- `docker compose up` starts the application, MySQL, and Redis.
- MySQL 8.0 is the database.
- Redis 7 is used for Bull job queues.

### Authentication
- JWT tokens issued via POST /api/auth/login.
- Tokens expire in 1 day (configurable).
- Authenticated routes protected by `JwtAuthGuard`.

### Testing
- Unit tests for: actions, services, controllers, policies, resources, DTOs.
- Tests use mocked repositories — no database required.
- Run with `npm test`.

---

## Architecture Decisions

See `Architecture-Guide.md` for a full explanation of each structural decision.
