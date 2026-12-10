import type { Data, Project, ProjectType, RepoSync, Status, Task, Column } from './types';
import { uid } from './store';

const DAY = 86_400_000;

async function gh(path: string, token: string, raw = false) {
  // cache: 'no-cache' 让浏览器带上 ETag 重新验证；内容没变时 GitHub 回 304，不占用次数
  const res = await fetch(`https://api.github.com${path}`, {
    cache: 'no-cache',
    headers: {
      Accept: raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  if (res.status === 404 && raw) return null;           // 文件不存在不算错
  if (!res.ok) {
    if (res.status === 403 || res.status === 429) throw new Error('GitHub 访问次数用完了，过一小时再试，或在设置里填 token');
    if (res.status === 404) throw new Error('找不到这个仓库或用户');
    if (res.status === 401) throw new Error('token 无效');
    throw new Error(`GitHub 返回 ${res.status}`);
  }
  return raw ? res.text() : res.json();
}

/* ---------- 一键导入：列出用户的仓库 ---------- */

export interface RepoInfo {
  fullName: string; name: string; desc: string; language: string | null;
  topics: string[]; pushedAt: string; fork: boolean; archived: boolean; homepage: string; isPrivate: boolean;
}

export async function listRepos(user: string, token: string): Promise<RepoInfo[]> {
  // 有 token 时列出自己的全部仓库（含私有），否则只列公开仓库
  const path = token ? '/user/repos?per_page=100&sort=pushed&affiliation=owner' : `/users/${encodeURIComponent(user)}/repos?per_page=100&sort=pushed`;
  const list = await gh(path, token);
  return list.map((r: any) => ({
    fullName: r.full_name, name: r.name, desc: r.description ?? '', language: r.language,
    topics: r.topics ?? [], pushedAt: r.pushed_at, fork: r.fork, archived: r.archived, homepage: r.homepage ?? '', isPrivate: r.private,
  }));
}

export function guessType(r: RepoInfo): ProjectType {
  const t = [r.name, r.desc, ...r.topics].join(' ').toLowerCase();
  if (/extension|chrome|userscript|plugin|插件|addon|vscode|obsidian|raycast/.test(t)) return '插件';
  if (/game|游戏|phaser|godot|unity|plinko|idle game|放置/.test(t)) return '游戏';
  if (/\bapp\b|ios|android|flutter|swiftui|react-native|expo/.test(t) || ['Swift', 'Kotlin', 'Dart', 'Java'].includes(r.language ?? '')) return 'App';
  if (/cli|tool|工具|bot|script|sdk|lib/.test(t)) return '工具';
  return '网页';
}

export function repoToProject(r: RepoInfo, type: ProjectType): Project {
  const idle = Date.now() - new Date(r.pushedAt).getTime();
  return {
    id: uid(), name: r.name, type, desc: r.desc, stack: r.language ? [r.language] : [], repo: r.fullName,
    status: r.archived || idle > 14 * DAY ? '暂停' : '进行中', liveUrl: r.homepage || undefined, next: '',
  };
}

/* ---------- 自动检测：项目类型和 AI 工具 ---------- */

const AI_MARKERS: [string, RegExp][] = [
  ['Claude Code', /^(CLAUDE\.md|\.claude)$/],
  ['Cursor', /^(\.cursor|\.cursorrules)$/],
  ['Codex', /^AGENTS\.md$/],
  ['Windsurf', /^(\.windsurfrules|\.windsurf)$/],
  ['Gemini CLI', /^GEMINI\.md$/],
  ['Cline', /^(\.clinerules)$/],
];

export function detectAi(names: string[]) {
  return AI_MARKERS.filter(([, re]) => names.some(n => re.test(n))).map(([tool]) => tool);
}

// 先看文件，判断不出来返回 undefined（交给关键词猜测）
export function detectType(names: string[], pkg: any): ProjectType | undefined {
  const has = (n: string) => names.includes(n);
  const deps = pkg ? Object.keys({ ...pkg.dependencies, ...pkg.devDependencies }) : [];
  const dep = (re: RegExp) => deps.some(d => re.test(d));
  if (has('manifest.json') || names.some(n => n.endsWith('.user.js')) || dep(/^(wxt|plasmo|@crxjs\/vite-plugin|webextension-polyfill)$/)) return '插件';
  if (has('project.godot') || (has('ProjectSettings') && has('Assets')) || dep(/^(phaser|pixi\.js|kaboom|kaplay|excalibur|@babylonjs\/core)$/)) return '游戏';
  if (has('pubspec.yaml') || has('Package.swift') || names.some(n => n.endsWith('.xcodeproj')) || has('build.gradle') || has('build.gradle.kts') || dep(/^(expo|react-native)$/)) return 'App';
  if (dep(/^(electron|@tauri-apps\/api)$/) || has('src-tauri')) return '工具';
  if ((pkg && pkg.bin) || has('Cargo.toml')) return '工具';
  if (has('index.html') || dep(/^(next|vite|astro|nuxt|@sveltejs\/kit|react-scripts|gatsby)$/)) return '网页';
  return undefined;
}

/* ---------- 一键同步：提交、issue、CLAUDE.md、TODO.md ---------- */

interface Issue { number: number; title: string; closed: boolean; bug: boolean }
export interface FullSync { sync: RepoSync; issues: Issue[]; rules: { file: string; body: string } | null; todo: string | null; type?: ProjectType; aiTools: string[] }

export async function syncRepo(repo: string, token: string, trackingIssues = false): Promise<FullSync> {
  // 每个项目通常只要 2~3 次请求：仓库信息 + 根目录文件列表 + 需要时再读 issue 和规则文件
  const [info, root] = await Promise.all([
    gh(`/repos/${repo}`, token),
    gh(`/repos/${repo}/contents/`, token).catch(() => []),
  ]);
  const names: string[] = (root as any[]).map(f => f.name);
  const files = new Set(names);
  const rulesFile = ['CLAUDE.md', 'AGENTS.md', 'GEMINI.md'].find(f => files.has(f));
  const [issues, rules, todo, pkgText] = await Promise.all([
    info.open_issues_count > 0 || trackingIssues ? gh(`/repos/${repo}/issues?state=all&per_page=100`, token) : [],
    rulesFile ? gh(`/repos/${repo}/contents/${rulesFile}`, token, true) : null,
    files.has('TODO.md') ? gh(`/repos/${repo}/contents/TODO.md`, token, true) : null,
    files.has('package.json') ? gh(`/repos/${repo}/contents/package.json`, token, true) : null,
  ]);
  let pkg: any = null;
  try { pkg = pkgText ? JSON.parse(pkgText) : null; } catch { /* package.json 格式不对就忽略 */ }
  const pushedAt: string = info.pushed_at;
  return {
    sync: {
      pushedAt,
      commits7d: Date.now() - new Date(pushedAt).getTime() < 7 * DAY ? 1 : 0,
      openIssues: (issues as any[]).filter(i => !i.pull_request && i.state === 'open').length || (info.open_issues_count ?? 0),
      url: info.html_url,
      checkedAt: new Date().toISOString(),
    },
    issues: (issues as any[]).filter(i => !i.pull_request).map(i => ({
      number: i.number, title: i.title, closed: i.state === 'closed',
      bug: (i.labels ?? []).some((l: any) => /bug/i.test(typeof l === 'string' ? l : l.name)),
    })),
    rules: rulesFile && rules ? { file: rulesFile, body: rules } : null,
    todo,
    type: detectType(names, pkg),
    aiTools: detectAi(names),
  };
}

function parseTodo(md: string) {
  return md.split('\n').map(l => l.match(/^\s*[-*]\s+\[( |x|X)\]\s+(.+)$/)).filter(Boolean)
    .map(m => ({ done: m![1] !== ' ', text: m![2].trim() }));
}

// 把一个项目的同步结果合并进数据：issue 和 TODO.md 变成看板任务，CLAUDE.md 进 Prompt 库
export function mergeSync(d: Data, projectId: string, r: FullSync): Data {
  const items: { source: string; title: string; done: boolean; tag: Task['tag'] }[] = [
    ...r.issues.map(i => ({ source: `issue#${i.number}`, title: `#${i.number} ${i.title}`, done: i.closed, tag: (i.bug ? 'Bug' : '功能') as Task['tag'] })),
    ...(r.todo ? parseTodo(r.todo).map(t => ({ source: `todo:${t.text}`, title: t.text, done: t.done, tag: '功能' as Task['tag'] })) : []),
  ];
  const tasks = [...d.tasks];
  for (const it of items) {
    const i = tasks.findIndex(t => t.projectId === projectId && t.source === it.source);
    if (i === -1) {
      tasks.push({ id: uid(), projectId, title: it.title, tag: it.tag, col: it.done ? 3 : 0, source: it.source });
    } else {
      const t = tasks[i];
      // 关闭/勾掉 → 完成；重新打开 → 回到待办；其余保持你在看板里拖到的位置
      const col: Column = it.done ? 3 : t.col === 3 ? 0 : t.col;
      tasks[i] = { ...t, title: it.title, col };
    }
  }

  let prompts = d.prompts;
  if (r.rules) {
    const i = prompts.findIndex(p => p.projectId === projectId && p.source === r.rules!.file);
    prompts = i === -1
      ? [...prompts, { id: uid(), projectId, kind: '项目规则', title: r.rules.file, body: r.rules.body, uses: 0, source: r.rules.file }]
      : prompts.map((p, k) => k === i ? { ...p, body: r.rules!.body } : p);
  }

  return { ...d, tasks, prompts, projects: d.projects.map(p => p.id === projectId ? { ...p, sync: r.sync, aiTools: r.aiTools, type: !p.typeLocked && r.type ? r.type : p.type } : p) };
}

/* ---------- 显示 ---------- */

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
  return `最后推送 ${ago(s.pushedAt)} · ${s.openIssues} 个未关 issue`;
}
