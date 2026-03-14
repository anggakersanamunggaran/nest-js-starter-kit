import { IsEmail, IsNotEmpty, IsString, Length, MinLength } from 'class-validator';

/**
 * CreateUserDto — Request boundary validator.
 *
 * This class is used exclusively by the NestJS ValidationPipe at the HTTP
 * boundary. It carries class-validator decorators and is transformed from
 * the raw request body via the global ValidationPipe.
 *
 * It is NOT passed between service layers. Once validated, the controller
 * calls CreateUserData.fromRequest(dto) to produce the internal data object.
 *
 * Separation of concerns:
 *   - CreateUserDto: concerns itself with HTTP input validation rules
 *   - CreateUserData: concerns itself with what the domain layer needs
 */
export class CreateUserDto {
  @IsEmail({}, { message: 'A valid email address is required.' })
  @IsNotEmpty({ message: 'Email must not be empty.' })
  email: string;

  @MinLength(8, { message: 'Password must be at least 8 characters.' })
  @IsString()
  password: string;

  @Length(3, 50, { message: 'Name must be between 3 and 50 characters.' })
  @IsString()
  name: string;
}
