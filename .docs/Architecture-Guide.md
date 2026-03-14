# Architecture Guide — NestJS SOLID Starter Kit

## Philosophy

> "Business logic stays in Services and Actions, efficiency lives in Containers, and quality is baked into the Code."

This boilerplate enforces SOLID principles through its folder structure and module wiring — making the right pattern the path of least resistance, and the anti-pattern structurally difficult to fall into.

---

## Request Lifecycle

```
HTTP Request
    │
    ▼
ValidationPipe (global) — validates DTO, strips unknown fields
    │
    ▼
Controller — converts DTO → Data, calls Action or Service, returns Resource
    │
    ├─── Write path ──► Action.execute() ──► Repository.create() ──► DB
    │                        │
    │                        └──► Queue.add() ──► (async) Processor
    │
    └─── Read path ───► Service.getActiveUsers() ──► Repository.findAllActive() ──► DB
    │
    ▼
UserResource — strips password, resolves can_edit
    │
    ▼
HTTP Response

                  ⟱ (on domain error)
DomainExceptionFilter — catches DomainException, returns structured JSON
```

---

## Layer Responsibilities

### Controller (`users.controller.ts`)
The controller is deliberately thin. Its only job is:
1. Accept a validated, transformed request.
2. Convert the HTTP DTO to an internal Data object.
3. Delegate to an Action (write) or Service (read).
4. Apply response transformation via the Resource class.
5. Return the response.

**What controllers must never do:** database queries, business logic, direct use of TypeORM entities for mutations, try/catch for domain errors.

### Service (`user.service.ts`) — Read-Only
The service handles only reads (queries). It is intentionally stripped of any mutation capability. This prevents the classic "fat service" anti-pattern where a service accumulates write and read logic until it becomes unmaintainable.

### Action (`create-user.action.ts`) — Write Operations
Each mutation gets its own Action class with a single `execute()` method. This is a CQRS-lite pattern. Benefits:
- Single Responsibility Principle: each action does one thing.
- Actions are individually unit-testable.
- Write logic does not pollute the read path.
- Adding a new write operation means adding a new file, not modifying an existing one (Open/Closed).

### Repository (`user.repository.ts`)
All database queries live here. The repository:
- Is the only layer that knows TypeORM exists.
- Translates database errors (e.g., duplicate key) into domain exceptions.
- Owns password hashing (the only layer that needs to know passwords are hashed).

### Repository Interface (`contracts/user-repository.interface.ts`)
Services and actions depend on `IUserRepository`, never on `UserRepository` directly. The binding is declared in the module:

```typescript
{ provide: USER_REPOSITORY, useClass: UserRepository }
```

This is **Dependency Inversion** in practice. It means:
- The service layer is fully decoupled from TypeORM.
- Tests inject a mock without touching the database.
- Swapping from MySQL to PostgreSQL requires only a new concrete repository.

### Policy (`user.policy.ts`)
Authorization logic is centralized here. The policy receives domain objects (User entities), not HTTP objects. It is pure business logic with no framework dependencies — completely unit-testable.

### Resource (`user.resource.ts`)
Response transformation lives here. The resource is the single source of truth for what the API response looks like. This means:
- Password can never accidentally appear in a response.
- Changing the response shape requires touching only this file.

### Exception Hierarchy
```
DomainException (abstract base)
    ├── DuplicateEmailException  → HTTP 409
    └── UserNotFoundException    → HTTP 404
```

Repository throws domain exceptions. The global `DomainExceptionFilter` catches them and serializes to JSON. Controllers never use try/catch.

---

## SOLID Compliance Map

| Principle | Implementation |
|-----------|----------------|
| S — Single Responsibility | Controller (routing only), Service (reads only), Action (one mutation), Repository (DB access only), Policy (authorization only), Resource (response shaping only) |
| O — Open/Closed | Adding a new mutation = new Action file. Adding a new role permission = new case in Policy switch. Neither requires modifying existing code. |
| L — Liskov Substitution | `UserRepository` implements `IUserRepository`. Any compliant implementation can be substituted without breaking callers. |
| I — Interface Segregation | `IUserRepository` exposes only the methods callers need. The interface has no fat/unused methods. |
| D — Dependency Inversion | All services and actions inject `IUserRepository` (the abstraction). The binding from interface → concrete class lives in the module. |

---

## Module Structure

```
UsersModule
├── imports:   TypeOrmModule (User, Order), BullModule (queues)
├── providers: USER_REPOSITORY → UserRepository, UserService, CreateUserAction,
│              UserPolicy, WelcomeUserProcessor, AdminNewUserProcessor
└── controllers: UsersController

AuthModule
├── imports:   PassportModule, JwtModule, TypeOrmModule (User)
├── providers: AuthService, JwtStrategy, USER_REPOSITORY → UserRepository
└── controllers: AuthController

AppModule
├── imports:   ConfigModule (global), TypeOrmModule (async), BullModule (async),
│              UsersModule, AuthModule
```

---

## Queue Architecture

Email dispatch is non-blocking. The HTTP response returns to the client the moment the user is persisted. Emails are enqueued as Bull jobs and processed asynchronously by dedicated Processor classes.

```
CreateUserAction.execute()
    │
    ├── userRepository.create(data)          ← waits
    │
    └── Promise.all([
            welcomeQueue.add(payload),       ← non-blocking
            adminQueue.add(payload),         ← non-blocking
        ])
        (failure here is silently logged — never fails the HTTP response)
```

**Bull queues require Redis.** The docker-compose includes Redis out of the box.

---

## Testing Strategy

Tests mock the repository interface. This means:
- No database connection is needed to run tests.
- Tests are fast (sub-100ms per suite).
- Repository behavior is tested separately (integration tests, not included here).

Each layer has its own test file:

| File | What it tests |
|------|--------------|
| `create-user.action.spec.ts` | Action dispatches to repo and queues correctly |
| `user.service.spec.ts` | Service delegates to repo |
| `users.controller.spec.ts` | Controller calls action/service, returns resource |
| `user.policy.spec.ts` | All can_edit permission combinations |
| `user.resource.spec.ts` | Response transformation, password exclusion |
| `create-user.data.spec.ts` | DTO factory and defaults |
| `get-users.data.spec.ts` | Query DTO mapping and offset calculation |
