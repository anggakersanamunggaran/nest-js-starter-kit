# Custom Domain Exceptions

## The Goal: Meaningful Errors at Every Layer

Raw database errors (like `QueryFailedError` with code `ER_DUP_ENTRY`) are infrastructure concerns. They should never bubble up through your service layer. Domain exceptions translate these low-level errors into meaningful, named exceptions that carry business meaning.

---

## Exception Hierarchy

```
Error (built-in)
  └── DomainException (abstract base)
        ├── DuplicateEmailException  — 409 Conflict
        └── UserNotFoundException    — 404 Not Found
```

Every custom domain exception extends `DomainException`, which carries:
- `message`: Human-readable description
- `errorCode`: Machine-readable identifier (e.g., `DUPLICATE_EMAIL`)
- `statusCode`: The HTTP status code to use in the response

---

## Base Class

```typescript
export abstract class DomainException extends Error {
  constructor(
    message: string,
    public readonly errorCode: string,
    public readonly statusCode: number,
  ) {
    super(message);
    this.name = this.constructor.name;
    Object.setPrototypeOf(this, new.target.prototype); // ← required for correct instanceof
  }
}
```

The `Object.setPrototypeOf` call is critical. Without it, `exception instanceof DuplicateEmailException` returns `false` when the class extends a built-in (`Error`), due to how TypeScript compiles class hierarchies.

---

## Defining a New Exception

```typescript
// exceptions/duplicate-email.exception.ts
export class DuplicateEmailException extends DomainException {
  constructor(email: string) {
    super(
      `A user with email "${email}" already exists.`,
      'DUPLICATE_EMAIL',
      409,
    );
  }
}
```

---

## Throwing in the Repository

The repository is the only place where database errors are caught. It translates them into domain exceptions:

```typescript
async create(data: CreateUserData): Promise<User> {
  try {
    // ... TypeORM create/save
  } catch (error) {
    if (
      error instanceof QueryFailedError &&
      (error as any).code === 'ER_DUP_ENTRY'
    ) {
      throw new DuplicateEmailException(data.email); // ← domain exception
    }
    throw error; // ← unexpected errors re-thrown as-is
  }
}
```

No other layer (service, action, controller) ever catches a TypeORM error.

---

## Global Exception Filter

The `DomainExceptionFilter` is registered globally in `main.ts` and catches all `DomainException` subclasses:

```typescript
@Catch(DomainException)
export class DomainExceptionFilter implements ExceptionFilter {
  catch(exception: DomainException, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    response.status(exception.statusCode).json({
      statusCode: exception.statusCode,
      error_code: exception.errorCode,
      message: exception.message,
      timestamp: new Date().toISOString(),
      path: ctx.getRequest<Request>().url,
    });
  }
}
```

Registered in `main.ts`:
```typescript
app.useGlobalFilters(new DomainExceptionFilter());
```

---

## Flow: From DB Error to JSON Response

```
MySQL: Duplicate entry 'jane@example.com' for key 'users.email'
    │
    ▼ TypeORM wraps it as:
QueryFailedError { code: 'ER_DUP_ENTRY' }
    │
    ▼ UserRepository catches it, rethrows as:
DuplicateEmailException { message: '...', errorCode: 'DUPLICATE_EMAIL', statusCode: 409 }
    │
    ▼ Propagates unhandled through:
CreateUserAction → UsersController
    │
    ▼ DomainExceptionFilter catches it:
HTTP 409 JSON response:
{
  "statusCode": 409,
  "error_code": "DUPLICATE_EMAIL",
  "message": "A user with email \"jane@example.com\" already exists.",
  "timestamp": "2024-06-15T12:00:00.000Z",
  "path": "/api/users"
}
```

Controllers never contain try/catch blocks. All error handling is centralized.

---

## Adding New Exceptions

1. Create `src/modules/users/exceptions/your-exception.exception.ts`
2. Extend `DomainException` with a meaningful `errorCode` and `statusCode`
3. Throw from the repository (or action if it's a pure domain rule)
4. No changes required to the filter or controllers

This is the **Open/Closed Principle**: open for extension (new exceptions), closed for modification (existing filter unchanged).
