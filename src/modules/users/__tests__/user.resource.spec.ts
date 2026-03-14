import { User } from '../entities/user.entity';
import { UserRole } from '../enums/user-role.enum';
import { UserResource } from '../resources/user.resource';
import { UserPolicy } from '../policies/user.policy';

describe('UserResource', () => {
  const buildUser = (id: number, role: UserRole, ordersCount = 0): User => ({
    id,
    name: 'Test User',
    email: `user${id}@example.com`,
    password: 'should-never-appear',
    role,
    active: true,
    createdAt: new Date('2024-06-15T12:00:00Z'),
    orders: [],
    ordersCount,
  });

  describe('toItem()', () => {
    it('should transform a User entity to a response item', () => {
      const user = buildUser(1, UserRole.User, 5);
      const item = UserResource.toItem(user, true);

      expect(item.id).toBe(1);
      expect(item.name).toBe('Test User');
      expect(item.email).toBe('user1@example.com');
      expect(item.role).toBe(UserRole.User);
      expect(item.active).toBe(true);
      expect(item.orders_count).toBe(5);
      expect(item.can_edit).toBe(true);
      expect(item.created_at).toBe('2024-06-15T12:00:00.000Z');
    });

    it('should never include the password field', () => {
      const user = buildUser(1, UserRole.User);
      const item = UserResource.toItem(user, false);

      expect(item).not.toHaveProperty('password');
    });
  });

  describe('toCreatedItem()', () => {
    it('should default orders_count to 0 for newly created users', () => {
      const user = buildUser(1, UserRole.User);
      const item = UserResource.toCreatedItem(user);

      expect(item.orders_count).toBe(0);
    });
  });

  describe('toPaginatedList()', () => {
    it('should build paginated metadata correctly', () => {
      const authUser = buildUser(1, UserRole.Admin);
      const users = [buildUser(2, UserRole.User), buildUser(3, UserRole.User)];
      const policy = new UserPolicy();

      const result = UserResource.toPaginatedList(
        users,
        authUser,
        (auth, target) => policy.canEdit(auth, target),
        50,
        2,
        15,
      );

      expect(result.meta.total).toBe(50);
      expect(result.meta.page).toBe(2);
      expect(result.meta.per_page).toBe(15);
      expect(result.meta.last_page).toBe(4);
      expect(result.data).toHaveLength(2);
    });

    it('should apply can_edit=true for all users when auth user is Admin', () => {
      const adminUser = buildUser(1, UserRole.Admin);
      const users = [
        buildUser(2, UserRole.User),
        buildUser(3, UserRole.Manager),
        buildUser(4, UserRole.Admin),
      ];
      const policy = new UserPolicy();

      const result = UserResource.toPaginatedList(
        users,
        adminUser,
        (auth, target) => policy.canEdit(auth, target),
        3,
        1,
        15,
      );

      result.data.forEach((item) => expect(item.can_edit).toBe(true));
    });
  });
});
