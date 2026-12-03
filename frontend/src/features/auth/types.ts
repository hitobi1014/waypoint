export interface AuthUser {
  id: number;
  username: string;
  name: string | null;
  avatarUrl: string | null;
  provider: 'GITHUB' | 'TEST';
}

export interface TestLoginRequest {
  username: string;
  password: string;
}
