export interface GithubProfile {
  id: number;
  login: string;
  name: string | null;
  avatarUrl: string | null;
}

/** GitHub `/user` 응답에서 프로필을 뽑는다. 필수 값(id, login)이 없으면 null */
export function toGithubProfile(attributes: Record<string, unknown>): GithubProfile | null {
  const { id, login, name, avatar_url: avatarUrl } = attributes;
  if (typeof id !== 'number' || !Number.isSafeInteger(id) || typeof login !== 'string' || login === '') return null;
  return {
    id,
    login,
    name: typeof name === 'string' ? name : null,
    avatarUrl: typeof avatarUrl === 'string' ? avatarUrl : null,
  };
}
