import { IsEmail, IsNotEmpty, IsString } from 'class-validator';

/**
 * LoginDto — Request boundary validator for POST /api/auth/login.
 */
export class LoginDto {
  @IsEmail({}, { message: 'A valid email address is required.' })
  @IsNotEmpty()
  email: string;

  @IsNotEmpty()
  @IsString()
  password: string;
}
