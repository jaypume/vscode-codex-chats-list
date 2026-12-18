import { createLocalizer, type Localize } from './i18n';
import path from 'node:path';
import { repositoryKey, type Directory, type RepositoryTarget } from './git';
import type { RepositoryPresentation } from './repositories';

/** Conversation metadata displayed in the project tree. */
export interface Chat {
  id: string;
  title: string;
  cwd: string;
  repository?: string;
  hasGit?: true;
  directory?: Directory;
  /** Codex recency timestamp in Unix seconds; 0 means unavailable. */
  recencyAt: number;
}

export interface ChatPage { chats: Chat[]; nextCursor: string | null }
export interface ProjectGroup {
  key: string;
  name: string;
  cwd: string;
  current: boolean;
  unknown?: boolean;
  repository?: string;
  preferenceAliases?: readonly string[];
  chats: Chat[];
}
export type Scope = 'current' | 'all';
export type Grouping = 'folder' | 'repository';
export type GroupOrder = 'recent' | 'name';
const byGroupName = new Intl.Collator(undefined, { sensitivity: 'base', numeric: true });

export interface WorkspaceProjects {
  roots: string[];
  remotes: ReadonlySet<string>;
  /** Shared Git directory to primary remote, or undefined for a local-only repository. */
  gitDirectories: ReadonlyMap<string, string | undefined>;
  targets?: ReadonlyMap<string, RepositoryTarget>;
  repositoryView?: ReadonlyMap<string, RepositoryPresentation>;
  assignments?: ReadonlyMap<string, RepositoryTarget>;
}

/** Validate and select fields from the app-server response. */
export function parsePage(value: unknown, t: Localize = createLocalizer()): ChatPage {
  if (!isRecord(value) || !Array.isArray(value.data)) throw new Error(t('errorInvalidResponse'));
  const chats: Chat[] = [];
  for (const row of value.data) {
    if (!isRecord(row) || typeof row.id !== 'string' || !/^[a-z0-9_-]{8,128}$/i.test(row.id)
      || typeof row.cwd !== 'string' || !row.cwd) continue;
    const title = typeof row.name === 'string' && row.name.trim() ? row.name : typeof row.preview === 'string' ? row.preview : '';
    const repository = isRecord(row.gitInfo) && typeof row.gitInfo.originUrl === 'string'
      ? repositoryKey(row.gitInfo.originUrl) : undefined;
    const hasGit = isRecord(row.gitInfo) && Boolean(row.gitInfo.sha || row.gitInfo.branch || row.gitInfo.originUrl);
    chats.push({ id: row.id, title: title.replace(/\s+/g, ' ').trim() || t('untitled'), cwd: row.cwd,
      ...(repository ? { repository } : {}),
      ...(hasGit ? { hasGit: true as const } : {}),
      recencyAt: typeof row.recencyAt === 'number' && Number.isFinite(row.recencyAt) && row.recencyAt > 0 ? row.recencyAt : 0 });
  }
  return { chats, nextCursor: typeof value.nextCursor === 'string' && value.nextCursor ? value.nextCursor : null };
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Only Windows paths are case-insensitive. Keep distinct macOS/Linux paths distinct. */
export function pathKey(value: string): string {
  const windows = /^[a-z]:[\\/]/i.test(value) || value.startsWith('\\\\');
  if (windows) return path.win32.normalize(value).replace(/[\\/]+$/, '').toLowerCase();
  return path.posix.normalize(value).replace(/\/$/, '') || '/';
}

/** Query exact workspace paths and their real paths so symlinked workspaces remain usable. */
export function uniquePaths(paths: string[]): string[] {
  return [...new Map(paths.map(value => [pathKey(value), value])).values()];
}

export function chatTarget(chat: Chat, workspace: Pick<WorkspaceProjects, 'assignments'>): RepositoryTarget | undefined {
  const assigned = workspace.assignments?.get(chat.id);
  if (assigned) return assigned;
  if (chat.repository) return { kind: 'remote', remote: chat.repository };
  return chat.directory?.kind === 'git' ? chat.directory : undefined;
}

function projectIdentity(target: RepositoryTarget, workspace: WorkspaceProjects): Omit<RepositoryPresentation, 'remote'> & { remote?: string } {
  if (target.kind === 'git') {
    const common = pathKey(target.common);
    const key = `git:${common}`;
    return workspace.repositoryView?.get(key) ?? {
      key, checkout: target.root, current: workspace.gitDirectories.has(common),
    };
  }
  const remote = workspace.repositoryView?.get(target.remote);
  const key = target.githubKey ?? `remote:${target.remote}`;
  const verified = target.githubKey ? workspace.repositoryView?.get(target.githubKey) : remote;
  return verified ?? {
    key,
    remote: target.remote,
    current: workspace.remotes.has(target.remote) && (!remote || remote.key === `remote:${target.remote}`),
  };
}

export function selectChats(
  chats: Chat[], workspace: WorkspaceProjects, scope: Scope, grouping: Grouping, showFolders: boolean, search: string,
): Chat[] {
  const roots = new Set(workspace.roots.map(pathKey));
  const selected = chats.filter(chat => {
    const target = grouping === 'repository' ? chatTarget(chat, workspace) : undefined;
    if (!showFolders && !target && !chat.repository && !chat.hasGit && chat.directory?.kind === 'folder') return false;
    return scope === 'all' || (target ? projectIdentity(target, workspace).current : roots.has(pathKey(chat.cwd)));
  });
  return filterTitles(selected, search)
    .sort((a, b) => b.recencyAt - a.recencyAt || a.id.localeCompare(b.id));
}

const searchableTitles = new WeakMap<Chat, string>();

function searchText(value: string): string {
  return value.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim();
}

/** Keep the existing result order and reuse normalized titles across keystrokes. */
export function filterTitles(chats: Chat[], search: string): Chat[] {
  const query = searchText(search);
  if (!query) return chats;
  return chats.filter(chat => {
    let title = searchableTitles.get(chat);
    if (title === undefined) {
      title = searchText(chat.title);
      searchableTitles.set(chat, title);
    }
    return title.includes(query);
  });
}

/** Group before rendering and disambiguate projects with the same folder basename. */
export function groupChats(chats: Chat[], roots: string[], grouping: Grouping = 'folder',
  workspace: WorkspaceProjects = { roots, remotes: new Set(), gitDirectories: new Map() },
  order?: GroupOrder,
): ProjectGroup[] {
  const rootKeys = new Set(workspace.roots.map(pathKey));
  const groups = new Map<string, ProjectGroup>();
  function project(target: RepositoryTarget | undefined, folder: string, unknown = false) {
    const repository = target && projectIdentity(target, workspace);
    const remote = repository?.remote;
    const cwd = repository?.checkout ?? remote ?? folder;
    const key = repository?.key ?? pathKey(folder);
    let group = groups.get(key);
    if (!group) {
      const normalized = (remote ?? cwd).replace(/\\/g, '/').replace(/\/$/, '');
      group = {
        key, name: normalized.split('/').at(-1) || cwd, cwd,
        current: repository?.current ?? rootKeys.has(pathKey(folder)),
        ...(remote ? { repository: remote, preferenceAliases: repository?.preferenceAliases } : {}),
        ...(unknown ? { unknown: true } : {}), chats: [],
      };
      groups.set(key, group);
    }
    return group;
  }
  if (grouping === 'repository') {
    for (const target of workspace.targets?.values() ?? []) {
      project(target, target.kind === 'git' ? target.root : target.remote);
    }
  }
  for (const chat of chats) {
    const target = grouping === 'repository' ? chatTarget(chat, workspace) : undefined;
    const unknown = grouping === 'repository' && !target && chat.directory?.kind !== 'folder' && !chat.hasGit;
    const group = project(target, chat.cwd, unknown);
    group.chats.push(chat);
    if (group.unknown && (chat.hasGit || chat.directory?.kind === 'folder')) group.unknown = false;
  }
  const result = [...groups.values()];
  for (const group of result) group.chats.sort((a, b) => b.recencyAt - a.recencyAt || a.id.localeCompare(b.id));
  return sortProjectGroups(result, order);
}

export function sortProjectGroups<T extends ProjectGroup>(groups: T[], order?: GroupOrder): T[] {
  return groups.sort((a, b) => {
    const byActivity = (b.chats[0]?.recencyAt ?? -1) - (a.chats[0]?.recencyAt ?? -1);
    if (!order) return Number(b.current) - Number(a.current) || byActivity || a.cwd.localeCompare(b.cwd);
    return (order === 'recent' ? byActivity : 0) || byGroupName.compare(a.name, b.name) || a.key.localeCompare(b.key);
  });
}
