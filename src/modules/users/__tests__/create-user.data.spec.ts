import { CreateUserData } from '../dto/create-user.data';
import { CreateUserDto } from '../dto/create-user.dto';
import { UserRole } from '../enums/user-role.enum';

describe('CreateUserData', () => {
  describe('fromRequest()', () => {
    it('should map DTO properties and default role to UserRole.User', () => {
      const dto: CreateUserDto = {
        name: 'Alice',
        email: 'alice@example.com',
        password: 'securepass',
      };

      const data = CreateUserData.fromRequest(dto);

      expect(data.name).toBe('Alice');
      expect(data.email).toBe('alice@example.com');
      expect(data.password).toBe('securepass');
      expect(data.role).toBe(UserRole.User);
    });
  });

  describe('constructor', () => {
    it('should allow overriding the default role', () => {
      const data = new CreateUserData('Bob', 'bob@example.com', 'pass', UserRole.Admin);
      expect(data.role).toBe(UserRole.Admin);
    });
  });
});
