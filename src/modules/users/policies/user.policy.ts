import { Injectable } from '@nestjs/common';
import { User } from '../entities/user.entity';
import { UserRole } from '../enums/user-role.enum';

/**
 * UserPolicy — Authorization logic for user-related operations.
 *
 * Authorization rules are centralized here, not scattered in controllers
 * or services. The policy operates on domain objects (User entities) and
 * returns booleans — it has no HTTP awareness.
 *
 * SOLID note: This satisfies Single Responsibility (the policy only decides
 * "who can do what") and is Open/Closed (adding a new role requires
 * extending the switch, not modifying the callers).
 */
@Injectable()
export class UserPolicy {
  /**
   * Determine whether the authenticated user may edit the target user.
   *
   * Rules:
   *   Admin   → can edit anyone
   *   Manager → can edit users with role=User only
   *   User    → can only edit themselves
   */
  canEdit(authUser: User, targetUser: User): boolean {
    switch (authUser.role) {
      case UserRole.Admin:
        return true;

      case UserRole.Manager:
        return targetUser.role === UserRole.User;

      case UserRole.User:
        return authUser.id === targetUser.id;

      default:
        return false;
    }
  }
}
