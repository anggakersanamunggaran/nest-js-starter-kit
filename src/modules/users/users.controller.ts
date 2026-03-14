import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreateUserAction } from './actions/create-user.action';
import { CreateUserData } from './dto/create-user.data';
import { CreateUserDto } from './dto/create-user.dto';
import { GetUsersData } from './dto/get-users.data';
import { GetUsersDto } from './dto/get-users.dto';
import { User } from './entities/user.entity';
import { UserPolicy } from './policies/user.policy';
import { PaginatedUsersResource, UserResource, UserResourceItem } from './resources/user.resource';
import { UserService } from './services/user.service';

/**
 * UsersController — Thin controller. The only responsibilities are:
 *   1. Receive the validated request.
 *   2. Convert DTO to domain data object.
 *   3. Delegate to the appropriate service or action.
 *   4. Transform the result to a response resource.
 *   5. Return the response.
 *
 * No business logic. No database queries. No conditional branching beyond
 * what is needed to call the right handler.
 */
@Controller('api/users')
export class UsersController {
  constructor(
    private readonly userService: UserService,
    private readonly createUserAction: CreateUserAction,
    private readonly userPolicy: UserPolicy,
  ) {}

  /**
   * POST /api/users
   *
   * Creates a new user. The ValidationPipe (registered globally in main.ts)
   * validates the request body against CreateUserDto before this handler runs.
   * On success, returns 201 with UserResource — password is never included.
   */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async store(@Body() dto: CreateUserDto): Promise<{ data: UserResourceItem }> {
    const data = CreateUserData.fromRequest(dto);
    const user = await this.createUserAction.execute(data);

    return { data: UserResource.toCreatedItem(user) };
  }

  /**
   * GET /api/users
   *
   * Returns a paginated list of active users. Requires authentication.
   * The authenticated user is used to resolve `can_edit` per policy rules.
   */
  @Get()
  @UseGuards(JwtAuthGuard)
  async index(
    @Query() dto: GetUsersDto,
    @Req() req: Request & { user: User },
  ): Promise<PaginatedUsersResource> {
    const filters = GetUsersData.fromRequest(dto);
    const [users, total] = await this.userService.getActiveUsers(filters);

    return UserResource.toPaginatedList(
      users,
      req.user,
      (authUser, targetUser) => this.userPolicy.canEdit(authUser, targetUser),
      total,
      filters.page,
      filters.perPage,
    );
  }
}
