import { useEffect, useState } from 'react';
import { useData, exportJson } from './store';
import { PALETTES, applyTheme } from './themes';
import type { Data, PaletteId } from './types';
import Overview from './pages/Overview';
import Board from './pages/Board';
import Prompts from './pages/Prompts';
import Logs from './pages/Logs';

export type SetData = (fn: (d: Data) => Data) => void;
const PAGES = ['项目总览', '任务看板', 'Prompt 与上下文', 'AI 会话日志'] as const;
type Page = (typeof PAGES)[number];

export default function App() {
  const [data, setData] = useData();
  const [page, setPage] = useState<Page>('项目总览');
  const [projectId, setProjectId] = useState(data.projects[0]?.id ?? '');
  const s = data.settings;

  useEffect(() => applyTheme(s.palette, s.pixel), [s.palette, s.pixel]);
  const setSettings = (patch: Partial<typeof s>) => setData(d => ({ ...d, settings: { ...d.settings, ...patch } }));

  const openProject = (id: string, p: Page) => { setProjectId(id); setPage(p); };
  const props = { data, setData: setData as SetData, projectId, setProjectId };

  const importJson = (file: File) => file.text().then(t => {
    try { const d = JSON.parse(t); setData(old => ({ ...old, ...d, settings: { ...old.settings, ...d.settings, token: old.settings.token } })); }
    catch { alert('这个文件不是有效的 VibeBoard 备份'); }
  });

  return (
    <div className="app">
      <nav className="nav" aria-label="主导航">
        <div className="logo"><i />VibeBoard</div>
        {PAGES.map(p => (
          <button key={p} className={'nav-btn' + (p === page ? ' on' : '')} onClick={() => setPage(p)}>{p}</button>
        ))}
        <div className="nav-foot">
          <label htmlFor="pal">配色</label>
          <select id="pal" value={s.palette} onChange={e => setSettings({ palette: e.target.value as PaletteId })}>
            {Object.entries(PALETTES).map(([id, p]) => <option key={id} value={id}>{p.name}</option>)}
          </select>
          <label><input type="checkbox" checked={s.pixel} onChange={e => setSettings({ pixel: e.target.checked })} style={{ width: 'auto', minHeight: 0 }} /> 像素风</label>
          <label htmlFor="tok">GitHub token（可选，只存在本机）</label>
          <input id="tok" type="password" value={s.token} placeholder="不填也能同步公开仓库" onChange={e => setSettings({ token: e.target.value.trim() })} />
          <div className="row">
            <button className="btn small" style={{ color: 'inherit' }} onClick={() => exportJson(data)}>导出</button>
            <label className="btn small" style={{ display: 'inline-flex', alignItems: 'center', color: 'inherit' }}>
              导入<input type="file" accept="application/json" hidden onChange={e => e.target.files?.[0] && importJson(e.target.files[0])} />
            </label>
          </div>
        </div>
      </nav>
      <main className="main">
        {page === '项目总览' && <Overview {...props} open={openProject} />}
        {page === '任务看板' && <Board {...props} />}
        {page === 'Prompt 与上下文' && <Prompts {...props} />}
        {page === 'AI 会话日志' && <Logs {...props} />}
      </main>
    </div>
  );
}

export function ProjectPicker({ data, projectId, setProjectId }: { data: Data; projectId: string; setProjectId: (id: string) => void }) {
  return (
    <select aria-label="选择项目" value={projectId} onChange={e => setProjectId(e.target.value)}
      style={{ minHeight: 36, padding: '0 10px', borderRadius: 'var(--rs)', border: 'var(--bw) solid var(--line)', background: 'var(--surf)' }}>
      {data.projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
    </select>
  );
}
