import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/**
 * JwtAuthGuard — Applies JWT authentication to a route.
 *
 * Usage: @UseGuards(JwtAuthGuard) on controller or method level.
 * After passing, request.user is populated with the authenticated User entity.
 */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}
