# Action Class Pattern (CQRS-lite)

## What is an Action Class?

An Action class encapsulates a single write operation (mutation). Each action has exactly one public method: `execute()`. This is inspired by the CQRS (Command Query Responsibility Segregation) pattern, applied at a pragmatic level without requiring a full CQRS framework.

---

## The Problem: Fat Service

Without action classes, all write logic ends up in the service:

```typescript
// Anti-pattern: fat service accumulates everything
@Injectable()
export class UserService {
  async getUsers() { ... }
  async createUser() { ... }      // ← mutation 1
  async updateUser() { ... }      // ← mutation 2
  async deleteUser() { ... }      // ← mutation 3
  async suspendUser() { ... }     // ← mutation 4
  async resetPassword() { ... }   // ← mutation 5
}
```

This violates SRP. The service grows unboundedly. Changing one mutation risks breaking another.

---

## The Solution: Action Classes

Each mutation gets its own class:

```
actions/
├── create-user.action.ts     ← CreateUserAction
├── update-user.action.ts     ← UpdateUserAction (future)
├── delete-user.action.ts     ← DeleteUserAction (future)
└── suspend-user.action.ts    ← SuspendUserAction (future)
```

The service becomes read-only:

```typescript
// user.service.ts — only reads
@Injectable()
export class UserService {
  async getActiveUsers(filters: GetUsersData): Promise<[User[], number]> {
    return this.userRepository.findAllActive(filters);
  }
  // Nothing else. Ever.
}
```

---

## Structure of an Action

```typescript
@Injectable()
export class CreateUserAction {
  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepository: IUserRepository,

    @InjectQueue(WELCOME_USER_QUEUE)
    private readonly welcomeQueue: Queue,
  ) {}

  // Single public method
  async execute(data: CreateUserData): Promise<User> {
    const user = await this.userRepository.create(data);
    await this.dispatchEmails(user); // side effect
    return user;
  }

  // Private helpers encapsulate sub-steps
  private async dispatchEmails(user: User): Promise<void> {
    await this.welcomeQueue.add({ userId: user.id, ... });
  }
}
```

---

## SOLID Benefits

| Principle | How Action Classes Help |
|-----------|------------------------|
| SRP | Each action has one reason to change |
| OCP | Adding a new mutation = new file, no modifications to existing code |
| DIP | Actions inject IUserRepository, not UserRepository |
| Testability | Each action is independently unit-testable |

---

## Controller Usage

The controller treats the action as a black box:

```typescript
@Post()
async store(@Body() dto: CreateUserDto) {
  const data = CreateUserData.fromRequest(dto);
  const user = await this.createUserAction.execute(data);
  return { data: UserResource.toCreatedItem(user) };
}
```

The controller does not know what `execute()` does internally — it only knows the contract: give it `CreateUserData`, get back a `User`.

---

## When to Add a New Action

Whenever you have a new write operation, create a new action file. The rule is:

- One user operation = one action class
- One action class = one `execute()` method
- Never add a second public method to an existing action

If two operations are always done together, compose actions or extract a domain service for that coordination — don't merge them into a single class.
