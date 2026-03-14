import { User } from '../entities/user.entity';
import { UserRole } from '../enums/user-role.enum';

/**
 * UserResourceItem — The shape of a single user in an API response.
 *
 * The password field is intentionally absent — it must never appear in
 * any API response. This class is the single source of truth for what
 * client-facing user data looks like.
 */
export interface UserResourceItem {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  active: boolean;
  orders_count: number;
  can_edit: boolean;
  created_at: string;
}

/**
 * PaginatedUsersResource — Paginated list response envelope.
 */
export interface PaginatedUsersResource {
  data: UserResourceItem[];
  meta: {
    total: number;
    page: number;
    per_page: number;
    last_page: number;
  };
}

/**
 * UserResource — Static transformer class.
 *
 * Responsible for mapping User entities to response shapes.
 * This is the ONLY place where entity-to-response transformation happens,
 * enforcing the Open/Closed principle: to change the response shape,
 * you only touch this file.
 */
export class UserResource {
  /**
   * Transform a single User entity into the API response item.
   *
   * @param user       The user entity (must not include password)
   * @param canEdit    Pre-resolved authorization flag from the policy layer
   */
  static toItem(user: User, canEdit: boolean): UserResourceItem {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      active: user.active,
      orders_count: user.ordersCount ?? 0,
      can_edit: canEdit,
      created_at: user.createdAt.toISOString(),
    };
  }

  /**
   * Transform a newly created user into the API response item.
   * orders_count defaults to 0 since the user was just created.
   */
  static toCreatedItem(user: User): UserResourceItem {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      active: user.active,
      orders_count: 0,
      can_edit: true, // creator always has edit rights on their own record
      created_at: user.createdAt.toISOString(),
    };
  }

  /**
   * Wrap a list of transformed items with pagination metadata.
   */
  static toPaginatedList(
    users: User[],
    authUser: User,
    canEditFn: (authUser: User, targetUser: User) => boolean,
    total: number,
    page: number,
    perPage: number,
  ): PaginatedUsersResource {
    return {
      data: users.map((user) => UserResource.toItem(user, canEditFn(authUser, user))),
      meta: {
        total,
        page,
        per_page: perPage,
        last_page: Math.ceil(total / perPage),
      },
    };
  }
}
