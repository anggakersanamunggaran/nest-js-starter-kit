import { UserPolicy } from '../policies/user.policy';
import { User } from '../entities/user.entity';
import { UserRole } from '../enums/user-role.enum';

describe('UserPolicy', () => {
  let policy: UserPolicy;

  const buildUser = (id: number, role: UserRole): User => ({
    id,
    name: 'Test',
    email: `user${id}@example.com`,
    password: 'hashed',
    role,
    active: true,
    createdAt: new Date(),
    orders: [],
  });

  beforeEach(() => {
    policy = new UserPolicy();
  });

  describe('canEdit()', () => {
    describe('Admin', () => {
      it('can edit any user regardless of their role', () => {
        const admin = buildUser(1, UserRole.Admin);

        expect(policy.canEdit(admin, buildUser(2, UserRole.Admin))).toBe(true);
        expect(policy.canEdit(admin, buildUser(3, UserRole.Manager))).toBe(true);
        expect(policy.canEdit(admin, buildUser(4, UserRole.User))).toBe(true);
        // Admin can also edit themselves
        expect(policy.canEdit(admin, admin)).toBe(true);
      });
    });

    describe('Manager', () => {
      it('can edit users with role=User', () => {
        const manager = buildUser(2, UserRole.Manager);
        const regularUser = buildUser(5, UserRole.User);

        expect(policy.canEdit(manager, regularUser)).toBe(true);
      });

      it('cannot edit other managers', () => {
        const manager = buildUser(2, UserRole.Manager);
        const otherManager = buildUser(3, UserRole.Manager);

        expect(policy.canEdit(manager, otherManager)).toBe(false);
      });

      it('cannot edit admins', () => {
        const manager = buildUser(2, UserRole.Manager);
        const admin = buildUser(1, UserRole.Admin);

        expect(policy.canEdit(manager, admin)).toBe(false);
      });

      it('cannot edit themselves (manager-self is not a User role)', () => {
        const manager = buildUser(2, UserRole.Manager);

        expect(policy.canEdit(manager, manager)).toBe(false);
      });
    });

    describe('User', () => {
      it('can edit only themselves', () => {
        const user = buildUser(5, UserRole.User);

        expect(policy.canEdit(user, user)).toBe(true);
      });

      it('cannot edit another regular user', () => {
        const user = buildUser(5, UserRole.User);
        const otherUser = buildUser(6, UserRole.User);

        expect(policy.canEdit(user, otherUser)).toBe(false);
      });

      it('cannot edit managers', () => {
        const user = buildUser(5, UserRole.User);
        const manager = buildUser(2, UserRole.Manager);

        expect(policy.canEdit(user, manager)).toBe(false);
      });

      it('cannot edit admins', () => {
        const user = buildUser(5, UserRole.User);
        const admin = buildUser(1, UserRole.Admin);

        expect(policy.canEdit(user, admin)).toBe(false);
      });
    });
  });
});
