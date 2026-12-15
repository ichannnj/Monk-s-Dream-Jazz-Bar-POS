export * from './floor';

export type UserRole =
  'admin' | 'accountant' | 'owner' | 'waiter' | 'cashier' | 'barista' | 'kitchen' | 'bartender';

export interface UserProfile {
  id: string;
  username: string;
  displayName: string;
  role: UserRole;
  isActive?: boolean;
}
