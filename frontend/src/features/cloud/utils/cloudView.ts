import {
  CLOUD_ROLES,
  type CloudRole,
} from '@/features/cloud/constants/cloud.ts';
import type {
  CloudAccount,
  CloudOverview,
  CloudUsage,
} from '@/features/cloud/types.ts';
import type { ProjectListItem } from '@/features/project/types.ts';

/** 로그인 계정을 구분하는 색. 유료(노랑)와 경고(주황, 빨강)에 쓰는 색은 뺀다 */
const LOGIN_COLORS = [
  'bg-tone-navy-solid',
  'bg-tone-slate-solid',
  'bg-tone-olive-solid',
  'bg-primary',
  'bg-tone-neutral-solid',
];

export interface AccountView extends CloudAccount {
  /** 표의 칸에 쓰는 짧은 이름 */
  shortLogin: string;
  colorClassName: string;
  usages: CloudUsage[];
  projectNames: string[];
}

/** 한 칸에 한 줄로 보여 주는 묶음. 서비스와 계정이 같은 항목(운영 DB, 개발 DB)은 하나로 합친다 */
export interface UsageGroup {
  key: string;
  project: ProjectListItem;
  role: CloudRole;
  name: string;
  account: AccountView;
  usages: CloudUsage[];
}

export interface ProjectRow {
  project: ProjectListItem;
  groups: Partial<Record<CloudRole, UsageGroup[]>>;
}

export interface CloudView {
  rows: ProjectRow[];
  /** 기타는 등록한 항목이 있을 때만 보여 준다 */
  roles: CloudRole[];
  platforms: { name: string; accounts: AccountView[] }[];
}

/** '@' 앞부분. 앞부분이 같은 다른 계정이 있으면 구분되지 않으므로 전체를 쓴다 */
const getShortLogin = (login: string, logins: string[]) => {
  const short = login.split('@')[0] || login;
  const isAmbiguous = logins.some(
    (other) => other !== login && other.split('@')[0] === short,
  );
  return isAmbiguous ? login : short;
};

const buildAccounts = (
  { accounts, usages }: CloudOverview,
  projects: Map<number, ProjectListItem>,
): AccountView[] => {
  // 같은 이메일은 플랫폼이 달라도 같은 색이다. 등록 순서로 정해 계정을 추가해도 기존 색이 바뀌지 않는다
  const logins = [
    ...new Set(
      accounts
        .toSorted((a, b) => a.id - b.id)
        .map(({ login }) => login.toLowerCase()),
    ),
  ];
  return accounts.map((account) => {
    const login = account.login.toLowerCase();
    const own = usages.filter(({ accountId }) => accountId === account.id);
    return {
      ...account,
      shortLogin: getShortLogin(login, logins),
      colorClassName: LOGIN_COLORS[logins.indexOf(login) % LOGIN_COLORS.length],
      usages: own,
      projectNames: [
        ...new Set(own.map(({ projectId }) => projects.get(projectId)!.name)),
      ],
    };
  });
};

const groupUsages = (
  project: ProjectListItem,
  usages: CloudUsage[],
  accounts: Map<number, AccountView>,
): ProjectRow['groups'] => {
  const groups = new Map<string, UsageGroup>();
  for (const usage of usages) {
    const account = accounts.get(usage.accountId);
    if (!account) continue;
    const name = usage.service ?? account.platform;
    // 따로 내는 요금이 있으면 금액이 가려지지 않게 합치지 않는다
    const key = [
      usage.role,
      account.id,
      name.toLowerCase(),
      usage.price === null ? '' : usage.id,
    ].join('|');
    const group = groups.get(key);
    if (group) group.usages.push(usage);
    else
      groups.set(key, {
        key,
        project,
        role: usage.role,
        name,
        account,
        usages: [usage],
      });
  }
  const byRole: ProjectRow['groups'] = {};
  for (const group of groups.values()) {
    (byRole[group.role] ??= []).push(group);
  }
  return byRole;
};

export const buildCloudView = (
  overview: CloudOverview,
  projectList: ProjectListItem[],
): CloudView => {
  const projects = new Map(projectList.map((p) => [p.id, p]));
  // 두 요청 사이에 삭제된 프로젝트의 항목은 뺀다
  const usages = overview.usages.filter((u) => projects.has(u.projectId));
  const accounts = buildAccounts({ ...overview, usages }, projects);
  const accountById = new Map(accounts.map((a) => [a.id, a]));

  const rows = projectList
    .map((project) => ({
      project,
      groups: groupUsages(
        project,
        usages.filter((u) => u.projectId === project.id),
        accountById,
      ),
    }))
    // 등록한 프로젝트를 먼저 보여 준다 (정렬은 안정적이라 나머지 순서는 그대로다)
    .toSorted(
      (a, b) =>
        Number(Object.keys(b.groups).length > 0) -
        Number(Object.keys(a.groups).length > 0),
    );

  const platforms = new Map<string, CloudView['platforms'][number]>();
  for (const account of accounts) {
    const key = account.platform.toLowerCase();
    const platform = platforms.get(key);
    if (platform) platform.accounts.push(account);
    else platforms.set(key, { name: account.platform, accounts: [account] });
  }

  return {
    rows,
    roles: CLOUD_ROLES.filter(
      (role) => role !== 'ETC' || usages.some((u) => u.role === 'ETC'),
    ),
    platforms: [...platforms.values()],
  };
};
