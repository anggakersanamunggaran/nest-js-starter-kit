/**
 * UserRole Enum
 *
 * Centralizes all possible user roles. Using an enum (not raw strings)
 * ensures that typos are caught at compile time and role values are
 * never scattered as magic strings throughout the codebase.
 */
export enum UserRole {
  Admin = 'admin',
  Manager = 'manager',
  User = 'user',
}
