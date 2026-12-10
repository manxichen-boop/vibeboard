export type ProjectType = '网页' | '游戏' | '插件' | 'App' | '工具';
export type Status = '想法' | '进行中' | '暂停' | '已上线';

export interface RepoSync {
  pushedAt: string;      // 最后一次推送
  commits7d: number;     // 最近 7 天是否有推送（1/0）
  openIssues: number;
  url: string;
  checkedAt: string;
  error?: string;
}

export interface Project {
  id: string;
  name: string;
  type: ProjectType;
  status: Status;
  desc: string;
  stack: string[];
  repo?: string;          // owner/name
  liveUrl?: string;
  next: string;
  sync?: RepoSync;
  typeLocked?: boolean;   // 用户手动改过类型，同步时不再自动覆盖
  aiTools?: string[];     // 自动认出的 AI 工具，如 Claude Code、Cursor
}

export type Column = 0 | 1 | 2 | 3;
export interface Task {
  id: string;
  projectId: string;
  title: string;
  tag: 'UI' | '功能' | 'Bug';
  col: Column;
  source?: string;        // 来自 GitHub 时的标识，如 issue#12、todo:文字
}

export interface Prompt {
  id: string;
  projectId: string;
  kind: '项目规则' | '关键决策' | 'Prompt';
  title: string;
  body: string;
  uses: number;
  source?: string;        // 来自仓库的文件名，如 CLAUDE.md
}

export interface Log {
  id: string;
  projectId: string;
  date: string;
  tool: string;
  result: '成功' | '部分成功' | '回滚';
  commit: string;
  goal: string;
  note: string;
}

export interface Settings {
  palette: PaletteId;
  pixel: boolean;
  token: string;          // 可选的 GitHub token，仅存在本机浏览器
  onboarded: boolean;     // 是否看过新手引导
  ghUser: string;         // GitHub 用户名，用于一键导入仓库
}

export type PaletteId = 'sapphire' | 'amber' | 'seasalt' | 'forest';

export interface Data {
  projects: Project[];
  tasks: Task[];
  prompts: Prompt[];
  logs: Log[];
  settings: Settings;
}
