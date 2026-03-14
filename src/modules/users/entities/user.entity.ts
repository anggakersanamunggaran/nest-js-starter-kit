import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { UserRole } from '../enums/user-role.enum';
import { Order } from './order.entity';

/**
 * User Entity
 *
 * Represents the `users` table. TypeORM decorators define the schema.
 * Note: `password` is excluded from SELECT by default via `select: false`
 * so it is never accidentally leaked in service/repository queries.
 * When you explicitly need the password (e.g., login), use
 * `addSelect('user.password')` in the query builder.
 */
@Entity('users')
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 255, unique: true })
  email: string;

  /**
   * Excluded from default SELECT results to prevent accidental exposure.
   * Any repository method that needs the password must opt-in explicitly.
   */
  @Column({ length: 255, select: false })
  password: string;

  @Column({ length: 255 })
  name: string;

  @Column({
    type: 'enum',
    enum: UserRole,
    default: UserRole.User,
  })
  role: UserRole;

  @Column({ default: true })
  active: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @OneToMany(() => Order, (order) => order.user)
  orders: Order[];

  /**
   * Virtual field populated by repository queries using COUNT().
   * Not a database column — only available after a specific aggregation query.
   */
  ordersCount?: number;
}
