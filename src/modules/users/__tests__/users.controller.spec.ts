import { Test, TestingModule } from '@nestjs/testing';
import { CreateUserAction } from '../actions/create-user.action';
import { CreateUserData } from '../dto/create-user.data';
import { CreateUserDto } from '../dto/create-user.dto';
import { GetUsersData } from '../dto/get-users.data';
import { GetUsersDto } from '../dto/get-users.dto';
import { User } from '../entities/user.entity';
import { UserRole } from '../enums/user-role.enum';
import { UserPolicy } from '../policies/user.policy';
import { UserService } from '../services/user.service';
import { UsersController } from '../users.controller';

describe('UsersController', () => {
  let controller: UsersController;
  let userServiceMock: { getActiveUsers: jest.Mock };
  let createUserActionMock: { execute: jest.Mock };
  let userPolicyMock: { canEdit: jest.Mock };

  const buildUser = (id: number, role: UserRole, overrides: Partial<User> = {}): User => ({
    id,
    name: 'Jane Doe',
    email: `user${id}@example.com`,
    password: 'hashed',
    role,
    active: true,
    createdAt: new Date('2024-01-01T00:00:00Z'),
    orders: [],
    ordersCount: 3,
    ...overrides,
  });

  beforeEach(async () => {
    userServiceMock = { getActiveUsers: jest.fn() };
    createUserActionMock = { execute: jest.fn() };
    userPolicyMock = { canEdit: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [
        { provide: UserService, useValue: userServiceMock },
        { provide: CreateUserAction, useValue: createUserActionMock },
        { provide: UserPolicy, useValue: userPolicyMock },
      ],
    }).compile();

    controller = module.get<UsersController>(UsersController);
  });

  describe('store() — POST /api/users', () => {
    it('should call CreateUserAction.execute with a CreateUserData and return the resource', async () => {
      const dto: CreateUserDto = {
        name: 'Jane Doe',
        email: 'jane@example.com',
        password: 'password123',
      };
      const createdUser = buildUser(1, UserRole.User);
      createUserActionMock.execute.mockResolvedValue(createdUser);

      const result = await controller.store(dto);

      expect(createUserActionMock.execute).toHaveBeenCalledTimes(1);
      expect(createUserActionMock.execute).toHaveBeenCalledWith(
        CreateUserData.fromRequest(dto),
      );

      // Controller returns the resource — password must not be present
      expect(result.data).not.toHaveProperty('password');
      expect(result.data.id).toBe(1);
      expect(result.data.email).toBe(createdUser.email);
    });
  });

  describe('index() — GET /api/users', () => {
    it('should return a paginated resource with can_edit resolved from the policy', async () => {
      const queryDto: GetUsersDto = { page: 1, perPage: 15, sortBy: 'created_at', sortOrder: 'DESC' };
      const authUser = buildUser(1, UserRole.Admin);
      const users = [buildUser(2, UserRole.User), buildUser(3, UserRole.Manager)];

      userServiceMock.getActiveUsers.mockResolvedValue([users, 2]);
      userPolicyMock.canEdit.mockReturnValue(true);

      const result = await controller.index(queryDto, { user: authUser } as any);

      expect(userServiceMock.getActiveUsers).toHaveBeenCalledWith(
        GetUsersData.fromRequest(queryDto),
      );
      expect(result.meta.total).toBe(2);
      expect(result.data).toHaveLength(2);
      // Password must never appear in any item
      result.data.forEach((item) => expect(item).not.toHaveProperty('password'));
    });

    it('should apply the policy for each user in the list', async () => {
      const queryDto: GetUsersDto = { page: 1, perPage: 15, sortBy: 'created_at', sortOrder: 'DESC' };
      const authUser = buildUser(5, UserRole.User);
      const targetUser = buildUser(5, UserRole.User); // same ID as authUser

      userServiceMock.getActiveUsers.mockResolvedValue([[targetUser], 1]);
      // Policy: user can only edit themselves
      userPolicyMock.canEdit.mockImplementation(
        (auth: User, target: User) => auth.id === target.id,
      );

      const result = await controller.index(queryDto, { user: authUser } as any);

      expect(result.data[0].can_edit).toBe(true);
      expect(userPolicyMock.canEdit).toHaveBeenCalledWith(authUser, targetUser);
    });
  });
});
