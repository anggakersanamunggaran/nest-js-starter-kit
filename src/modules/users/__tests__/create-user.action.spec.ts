import { Queue } from 'bull';
import { getQueueToken } from '@nestjs/bull';
import { Test, TestingModule } from '@nestjs/testing';
import { CreateUserAction } from '../actions/create-user.action';
import { USER_REPOSITORY } from '../contracts/user-repository.interface';
import { CreateUserData } from '../dto/create-user.data';
import { User } from '../entities/user.entity';
import { UserRole } from '../enums/user-role.enum';
import { DuplicateEmailException } from '../exceptions/duplicate-email.exception';
import { ADMIN_NEW_USER_QUEUE } from '../jobs/admin-new-user.job';
import { WELCOME_USER_QUEUE } from '../jobs/welcome-user.job';

/**
 * Unit tests for CreateUserAction.
 *
 * Because the action depends on IUserRepository (an interface) and Bull queues,
 * we inject mocks for both. This means these tests run without a database or
 * Redis connection — pure business logic testing.
 */
describe('CreateUserAction', () => {
  let action: CreateUserAction;
  let userRepositoryMock: { create: jest.Mock };
  let welcomeQueueMock: { add: jest.Mock };
  let adminQueueMock: { add: jest.Mock };

  const buildUser = (overrides: Partial<User> = {}): User => ({
    id: 1,
    name: 'Jane Doe',
    email: 'jane@example.com',
    password: 'hashed',
    role: UserRole.User,
    active: true,
    createdAt: new Date('2024-01-01T00:00:00Z'),
    orders: [],
    ...overrides,
  });

  beforeEach(async () => {
    userRepositoryMock = { create: jest.fn() };
    welcomeQueueMock = { add: jest.fn().mockResolvedValue(undefined) };
    adminQueueMock = { add: jest.fn().mockResolvedValue(undefined) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CreateUserAction,
        { provide: USER_REPOSITORY, useValue: userRepositoryMock },
        { provide: getQueueToken(WELCOME_USER_QUEUE), useValue: welcomeQueueMock },
        { provide: getQueueToken(ADMIN_NEW_USER_QUEUE), useValue: adminQueueMock },
      ],
    }).compile();

    action = module.get<CreateUserAction>(CreateUserAction);
  });

  describe('execute()', () => {
    it('should create a user and return the entity', async () => {
      const data = new CreateUserData('Jane Doe', 'jane@example.com', 'password123');
      const expectedUser = buildUser();
      userRepositoryMock.create.mockResolvedValue(expectedUser);

      const result = await action.execute(data);

      expect(result).toEqual(expectedUser);
      expect(userRepositoryMock.create).toHaveBeenCalledTimes(1);
      expect(userRepositoryMock.create).toHaveBeenCalledWith(data);
    });

    it('should enqueue welcome and admin notification emails after creation', async () => {
      const data = new CreateUserData('Jane Doe', 'jane@example.com', 'password123');
      const user = buildUser();
      userRepositoryMock.create.mockResolvedValue(user);

      await action.execute(data);

      expect(welcomeQueueMock.add).toHaveBeenCalledTimes(1);
      expect(welcomeQueueMock.add).toHaveBeenCalledWith({
        userId: user.id,
        name: user.name,
        email: user.email,
      });

      expect(adminQueueMock.add).toHaveBeenCalledTimes(1);
      expect(adminQueueMock.add).toHaveBeenCalledWith({
        userId: user.id,
        name: user.name,
        email: user.email,
      });
    });

    it('should still return the user even if email queuing fails', async () => {
      const data = new CreateUserData('Jane Doe', 'jane@example.com', 'password123');
      const user = buildUser();
      userRepositoryMock.create.mockResolvedValue(user);
      welcomeQueueMock.add.mockRejectedValue(new Error('Redis unavailable'));

      // Should NOT throw despite queue failure
      const result = await action.execute(data);
      expect(result).toEqual(user);
    });

    it('should propagate DuplicateEmailException from the repository', async () => {
      const data = new CreateUserData('Jane Doe', 'jane@example.com', 'password123');
      userRepositoryMock.create.mockRejectedValue(
        new DuplicateEmailException('jane@example.com'),
      );

      await expect(action.execute(data)).rejects.toThrow(DuplicateEmailException);
    });
  });
});
