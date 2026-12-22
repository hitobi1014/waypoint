import type { AuthProvider, UserRow } from '../../db/schema/index.js';

export interface MeResponse {
  id: number;
  username: string;
  name: string | null;
  avatarUrl: string | null;
  provider: AuthProvider;
}

export const toMeResponse = (user: UserRow): MeResponse => ({
  id: user.id,
  username: user.username,
  name: user.name,
  avatarUrl: user.avatarUrl,
  provider: user.provider,
});
