# NestJS SOLID Starter Kit

A production-ready NestJS boilerplate implementing a User Management REST API with strict SOLID principles, clean architecture patterns, and containerized deployment via Docker.

This is the NestJS equivalent of a Laravel SOLID boilerplate — same architectural philosophy, idiomatic NestJS implementation.

---

## Architecture Principles

| Principle | Implementation |
|-----------|----------------|
| Thin Controller | Controllers only receive, delegate, and respond. No logic. |
| Read/Write Separation | `UserService` is read-only. All mutations go through Action classes. |
| Repository Pattern | All DB queries live in repositories. Never in services or controllers. |
| Dependency Inversion | Services inject `IUserRepository` (interface), not `UserRepository` (class). Bound in module providers. |
| DTO Boundary | Two-DTO pattern: request validator DTO + internal domain data object with `fromRequest()` factory. |
| Action Classes | Each write operation is an `Action` class with a single `execute()` method (CQRS-lite). |
| Typed Enums | `UserRole` enum — no magic strings for roles anywhere. |
| Domain Exceptions | `DomainException` hierarchy thrown at the repository, caught by global `DomainExceptionFilter`. |
| Policy / Authorization | `UserPolicy.canEdit()` centralizes role-based edit permissions. |
| Response Resources | `UserResource` transforms entities to responses — password never exposed. |
| Async Email Dispatch | Bull queue processors handle emails after user creation. Non-blocking. |

---

## Tech Stack

- **NestJS 11** — Framework
- **TypeORM 0.3** + **MySQL 8** — Database
- **class-validator** + **class-transformer** — Request validation
- **@nestjs/jwt** + **passport-jwt** — Authentication
- **@nestjs/bull** + **Bull** + **Redis 7** — Async job queues
- **Jest** — Testing
- **Docker** + **docker-compose** — Containerization

---

## Folder Structure

```
src/
├── modules/
│   ├── users/
│   │   ├── __tests__/             Unit tests for all layers
│   │   ├── actions/               Write operations (CQRS-lite)
│   │   │   └── create-user.action.ts
│   │   ├── contracts/             Repository interface (Dependency Inversion)
│   │   │   └── user-repository.interface.ts
│   │   ├── dto/                   Request validators + internal data objects
│   │   │   ├── create-user.dto.ts
│   │   │   ├── create-user.data.ts
│   │   │   ├── get-users.dto.ts
│   │   │   └── get-users.data.ts
│   │   ├── entities/              TypeORM entities
│   │   │   ├── user.entity.ts
│   │   │   └── order.entity.ts
│   │   ├── enums/
│   │   │   └── user-role.enum.ts
│   │   ├── exceptions/            Domain exceptions
│   │   │   ├── domain.exception.ts
│   │   │   ├── duplicate-email.exception.ts
│   │   │   └── user-not-found.exception.ts
│   │   ├── jobs/                  Bull queue processors
│   │   │   ├── welcome-user.job.ts
│   │   │   └── admin-new-user.job.ts
│   │   ├── policies/
│   │   │   └── user.policy.ts
│   │   ├── repositories/
│   │   │   └── user.repository.ts
│   │   ├── resources/
│   │   │   └── user.resource.ts
│   │   ├── services/
│   │   │   └── user.service.ts    READ-ONLY
│   │   ├── users.controller.ts
│   │   └── users.module.ts
│   └── auth/
│       ├── dto/login.dto.ts
│       ├── guards/jwt-auth.guard.ts
│       ├── strategies/jwt.strategy.ts
│       ├── auth.service.ts
│       ├── auth.controller.ts
│       └── auth.module.ts
├── common/
│   └── filters/
│       └── domain-exception.filter.ts
├── config/
│   └── database.config.ts
├── app.module.ts
└── main.ts
```

---

## Getting Started

### 1. Copy environment file

```bash
cp .env.example .env
```

### 2. Start with Docker

```bash
docker compose up -d
```

This starts MySQL, Redis, and the NestJS application. The app will be available at `http://localhost:3000`.

### 3. Run locally (without Docker)

Ensure MySQL and Redis are running, update your `.env` with their connection details, then:

```bash
npm install
npm run start:dev
```

---

## API Endpoints

### Authentication

**POST /api/auth/login**
```json
{ "email": "admin@example.com", "password": "password" }
```
Returns `{ "access_token": "..." }`.

### Users

**POST /api/users** — Create a new user (public)
```json
{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "password": "securepass"
}
```
Returns HTTP 201 with user resource (no password).

**GET /api/users** — List active users (requires JWT)
```
Authorization: Bearer <access_token>

?search=jane&page=1&perPage=15&sortBy=created_at&sortOrder=DESC
```
Returns paginated list with `can_edit` field per user based on authenticated user's role.

---

## Authorization Rules (can_edit)

| Auth Role | Target Role | can_edit |
|-----------|-------------|----------|
| Admin | Anyone | true |
| Manager | User | true |
| Manager | Manager / Admin | false |
| User | Themselves | true |
| User | Anyone else | false |

---

## Running Tests

```bash
# All unit tests
npm test

# With coverage
npm run test:cov

# Watch mode
npm run test:watch
```

Tests use mocked repositories — no database or Redis required.

---

## Documentation

Detailed guides are in the `.docs/` folder:

| File | Contents |
|------|----------|
| `PRD-NestJS-Boilerplate.md` | Product requirements and feature specs |
| `Architecture-Guide.md` | Layer responsibilities, SOLID compliance map, request lifecycle |
| `dto.md` | Two-DTO pattern explained |
| `repository-interface.md` | Dependency inversion via repository interface |
| `action-class.md` | CQRS-lite action pattern |
| `custom-exception.md` | Domain exception hierarchy and global filter |
