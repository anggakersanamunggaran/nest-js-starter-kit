import { Test, TestingModule } from '@nestjs/testing';
import { USER_REPOSITORY } from '../contracts/user-repository.interface';
import { GetUsersData } from '../dto/get-users.data';
import { User } from '../entities/user.entity';
import { UserRole } from '../enums/user-role.enum';
import { UserService } from '../services/user.service';

describe('UserService', () => {
  let service: UserService;
  let userRepositoryMock: { findAllActive: jest.Mock };

  const buildUser = (overrides: Partial<User> = {}): User => ({
    id: 1,
    name: 'Jane Doe',
    email: 'jane@example.com',
    password: 'hashed',
    role: UserRole.User,
    active: true,
    createdAt: new Date('2024-01-01T00:00:00Z'),
    orders: [],
    ordersCount: 0,
    ...overrides,
  });

  beforeEach(async () => {
    userRepositoryMock = { findAllActive: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserService,
        { provide: USER_REPOSITORY, useValue: userRepositoryMock },
      ],
    }).compile();

    service = module.get<UserService>(UserService);
  });

  describe('getActiveUsers()', () => {
    it('should delegate to the repository and return the tuple', async () => {
      const filters = new GetUsersData(undefined, 1, 15, 'created_at', 'DESC');
      const users = [buildUser()];
      userRepositoryMock.findAllActive.mockResolvedValue([users, 1]);

      const [result, count] = await service.getActiveUsers(filters);

      expect(result).toEqual(users);
      expect(count).toBe(1);
      expect(userRepositoryMock.findAllActive).toHaveBeenCalledWith(filters);
    });

    it('should return an empty array when no active users exist', async () => {
      const filters = new GetUsersData(undefined, 1, 15, 'created_at', 'DESC');
      userRepositoryMock.findAllActive.mockResolvedValue([[], 0]);

      const [result, count] = await service.getActiveUsers(filters);

      expect(result).toEqual([]);
      expect(count).toBe(0);
    });
  });
});
