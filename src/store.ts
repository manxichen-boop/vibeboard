import { useEffect, useState } from 'react';
import type { Data } from './types';

const KEY = 'vibeboard:v1';
export const uid = () => Math.random().toString(36).slice(2, 10);

const SEED: Data = {
  settings: { palette: 'sapphire', pixel: true, token: '', onboarded: false, ghUser: '' },
  projects: [
    { id: 'demo', name: '示例项目', type: '网页', status: '进行中', desc: '这是一个示例。填上 GitHub 仓库后会自动同步提交和 issue。', stack: ['React', 'Vite'], repo: 'manxichen-boop/vibeboard', next: '点「编辑」换成你自己的项目' },
  ],
  tasks: [
    { id: uid(), projectId: 'demo', title: '连接第一个真实仓库', tag: '功能', col: 0 },
    { id: uid(), projectId: 'demo', title: '试试切换配色和像素风', tag: 'UI', col: 1 },
  ],
  prompts: [
    { id: uid(), projectId: 'demo', kind: 'Prompt', title: '修 bug 模板', uses: 0, body: '现象：…\n期望：…\n复现步骤：…\n只改与这个问题相关的文件，改之前先说明你的修改计划。' },
  ],
  logs: [],
};

function load(): Data {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) { const d = JSON.parse(raw); return { ...SEED, ...d, settings: { ...SEED.settings, ...d.settings } }; }
  } catch { /* 读取失败就用示例数据 */ }
  return SEED;
}

export function useData() {
  const [data, setData] = useState<Data>(load);
  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* 存储不可用时忽略 */ }
  }, [data]);
  return [data, setData] as const;
}

export function exportJson(data: Data) {
  const safe = { ...data, settings: { ...data.settings, token: '' } };
  const blob = new Blob([JSON.stringify(safe, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'vibeboard-backup.json';
  a.click();
}
