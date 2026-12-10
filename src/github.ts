import type { Project, RepoSync, Status } from './types';

const DAY = 86_400_000;

async function gh(path: string, token: string) {
  const res = await fetch(`https://api.github.com${path}`, {
    headers: { Accept: 'application/vnd.github+json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  });
  if (!res.ok) throw new Error(res.status === 403 ? 'GitHub 访问次数用完了，稍后再试或在设置里填 token' : `GitHub 返回 ${res.status}`);
  return res.json();
}

export async function syncRepo(repo: string, token: string): Promise<RepoSync> {
  const since = new Date(Date.now() - 7 * DAY).toISOString();
  const [info, commits] = await Promise.all([
    gh(`/repos/${repo}`, token),
    gh(`/repos/${repo}/commits?since=${since}&per_page=100`, token),
  ]);
  return {
    pushedAt: info.pushed_at,
    commits7d: Array.isArray(commits) ? commits.length : 0,
    openIssues: info.open_issues_count ?? 0,
    url: info.html_url,
    checkedAt: new Date().toISOString(),
  };
}

// 根据同步结果自动推断状态：14 天无推送 → 暂停；有新提交 → 进行中
export function autoStatus(p: Project): Status {
  if (!p.sync || p.sync.error || p.status === '已上线') return p.status;
  const idle = Date.now() - new Date(p.sync.pushedAt).getTime();
  if (idle > 14 * DAY) return '暂停';
  if (p.sync.commits7d > 0) return '进行中';
  return p.status;
}

export function ago(iso: string) {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return '刚刚';
  if (m < 60) return `${m} 分钟前`;
  if (m < 1440) return `${Math.round(m / 60)} 小时前`;
  return `${Math.round(m / 1440)} 天前`;
}

export function syncLine(p: Project) {
  const s = p.sync;
  if (!p.repo) return '未连接仓库';
  if (!s) return '还没同步';
  if (s.error) return `同步失败：${s.error}`;
  return `最后推送 ${ago(s.pushedAt)} · 7 天 ${s.commits7d} 次提交 · ${s.openIssues} 个未关 issue`;
}
