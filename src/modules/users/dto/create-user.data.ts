import { UserRole } from '../enums/user-role.enum';
import { CreateUserDto } from './create-user.dto';

/**
 * CreateUserData — Internal domain DTO for user creation.
 *
 * This is the data object passed between the Action and Repository layers.
 * It is intentionally separate from CreateUserDto:
 *
 *   - CreateUserDto knows about HTTP validation rules (decorators)
 *   - CreateUserData knows about domain defaults (e.g. default role)
 *
 * The `fromRequest()` static factory is the single conversion point,
 * keeping the controller thin — it just calls this method and moves on.
 *
 * All properties are readonly to enforce immutability once constructed.
 */
export class CreateUserData {
  constructor(
    public readonly name: string,
    public readonly email: string,
    public readonly password: string,
    public readonly role: UserRole = UserRole.User,
  ) {}

  static fromRequest(dto: CreateUserDto): CreateUserData {
    return new CreateUserData(dto.name, dto.email, dto.password);
  }
}
