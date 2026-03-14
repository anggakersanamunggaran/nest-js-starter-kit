# Repository Interface Pattern

## What and Why

The Repository Pattern abstracts data access behind an interface so that services and actions never import TypeORM directly. This is the **Dependency Inversion Principle** applied to database access.

---

## Without the Pattern (Anti-pattern)

```typescript
// Anti-pattern: service imports concrete repository
import { UserRepository } from '../repositories/user.repository';

@Injectable()
export class UserService {
  constructor(private readonly repo: UserRepository) {} // ← depends on concrete class
}
```

Problems:
- The service is coupled to TypeORM. Switch ORMs and every service breaks.
- You cannot unit test the service without a real database.
- The service is no longer independently deployable as a module.

---

## With the Pattern (Correct)

### Step 1: Define the Interface

```typescript
// contracts/user-repository.interface.ts
export interface IUserRepository {
  findAllActive(filters: GetUsersData): Promise<[User[], number]>;
  findById(id: number): Promise<User>;
  findByEmailWithPassword(email: string): Promise<User | null>;
  create(data: CreateUserData): Promise<User>;
}

export const USER_REPOSITORY = Symbol('USER_REPOSITORY');
```

The Symbol token is important — it avoids string collision with other injection tokens.

### Step 2: Implement the Interface

```typescript
// repositories/user.repository.ts
@Injectable()
export class UserRepository implements IUserRepository {
  constructor(@InjectRepository(User) private readonly repo: Repository<User>) {}

  async create(data: CreateUserData): Promise<User> {
    // TypeORM-specific code lives here, nowhere else
  }
}
```

### Step 3: Bind in the Module

```typescript
// users.module.ts
providers: [
  { provide: USER_REPOSITORY, useClass: UserRepository },
  UserService,
  CreateUserAction,
]
```

### Step 4: Inject via Token

```typescript
// user.service.ts
@Injectable()
export class UserService {
  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepository: IUserRepository, // ← interface, not class
  ) {}
}
```

---

## Testability

Because the service depends on an interface, unit tests inject a plain mock object:

```typescript
const repositoryMock = {
  findAllActive: jest.fn().mockResolvedValue([[], 0]),
};

const module = await Test.createTestingModule({
  providers: [
    UserService,
    { provide: USER_REPOSITORY, useValue: repositoryMock }, // ← mock injected
  ],
}).compile();
```

No database. No TypeORM. No connection setup. Pure business logic testing.

---

## Swapping Implementations

Want to switch from MySQL to PostgreSQL? Or use an in-memory repository for integration tests?

```typescript
// In your test module or a different environment module:
{ provide: USER_REPOSITORY, useClass: InMemoryUserRepository }
```

The service and action code never changes. Only the binding changes.
