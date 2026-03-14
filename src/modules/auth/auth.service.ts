import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import type { IUserRepository } from '../users/contracts/user-repository.interface';
import { USER_REPOSITORY } from '../users/contracts/user-repository.interface';
import { LoginDto } from './dto/login.dto';

/**
 * AuthService — Handles authentication concerns.
 *
 * Responsibilities:
 *   1. Validate credentials against the stored hashed password.
 *   2. Issue a signed JWT on successful validation.
 *
 * Note: depends on IUserRepository (not the concrete class) so this service
 * is fully mockable in tests without a database connection.
 */
@Injectable()
export class AuthService {
  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepository: IUserRepository,
    private readonly jwtService: JwtService,
  ) {}

  async login(dto: LoginDto): Promise<{ access_token: string }> {
    const user = await this.userRepository.findByEmailWithPassword(dto.email);

    if (!user || !(await bcrypt.compare(dto.password, user.password))) {
      throw new UnauthorizedException('Invalid email or password.');
    }

    const payload = { sub: user.id, email: user.email };
    const token = this.jwtService.sign(payload);

    return { access_token: token };
  }
}
