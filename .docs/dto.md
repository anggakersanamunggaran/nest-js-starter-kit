# DTO Pattern

## Two-DTO Pattern: Why Two Files Per Feature?

This codebase uses two separate objects per feature: a **request validator DTO** and an **internal data object**. This is deliberate.

---

## The Problem with a Single DTO

Using one class for both HTTP validation and inter-layer data passing creates a subtle coupling problem:

```typescript
// Anti-pattern: one class does two things
@Post()
async store(@Body() dto: CreateUserDto) {
  await this.userService.create(dto); // ← service now knows about @IsEmail()
}
```

The service layer now implicitly depends on the class-validator decorators. If you change validation rules, you might break service contracts. If you change the service contract, you might break validation. These concerns should not be coupled.

---

## Solution: Request Validator + Domain Data Object

### 1. Request Validator DTO (`create-user.dto.ts`)
Handles only HTTP boundary validation. Decorated with class-validator annotations.

```typescript
export class CreateUserDto {
  @IsEmail({}, { message: 'A valid email address is required.' })
  @IsNotEmpty()
  email: string;

  @MinLength(8)
  password: string;

  @Length(3, 50)
  name: string;
}
```

This class is consumed ONLY by the NestJS `ValidationPipe`. It never crosses the controller boundary into the service layer.

### 2. Internal Domain Data Object (`create-user.data.ts`)
The actual object passed between layers. Immutable (all `readonly`). Has no decorators. Contains domain defaults (e.g., default role).

```typescript
export class CreateUserData {
  constructor(
    public readonly name: string,
    public readonly email: string,
    public readonly password: string,
    public readonly role: UserRole = UserRole.User, // domain default
  ) {}

  static fromRequest(dto: CreateUserDto): CreateUserData {
    return new CreateUserData(dto.name, dto.email, dto.password);
  }
}
```

The `fromRequest()` static factory is the single conversion point, keeping the controller to a one-liner:

```typescript
const data = CreateUserData.fromRequest(dto);
```

---

## Benefits of This Pattern

| Concern | Where it lives |
|---------|----------------|
| HTTP validation rules | `CreateUserDto` |
| Domain defaults (e.g., role) | `CreateUserData` |
| Immutability enforcement | `CreateUserData` (readonly fields) |
| Layer coupling | None — each layer only knows what it needs |

---

## Data Flow

```
HTTP Request body (raw JSON)
    │
    ▼  (ValidationPipe)
CreateUserDto — validated, whitelisted
    │
    ▼  (Controller: CreateUserData.fromRequest(dto))
CreateUserData — immutable, domain-aware
    │
    ▼
CreateUserAction.execute(data)
    │
    ▼
UserRepository.create(data)
```

The controller is the only place where the two objects meet. Below the controller, only `CreateUserData` exists.
