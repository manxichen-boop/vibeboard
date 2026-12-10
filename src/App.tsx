import { useEffect, useState } from 'react';
import { useData } from './store';
import { applyTheme } from './themes';
import type { Data } from './types';
import Settings from './pages/Settings';
import Onboarding from './Onboarding';
import Overview from './pages/Overview';
import Board from './pages/Board';
import Prompts from './pages/Prompts';
import Logs from './pages/Logs';

export type SetData = (fn: (d: Data) => Data) => void;
const PAGES = ['项目总览', '任务看板', 'Prompt 与上下文', 'AI 会话日志'] as const;
type Page = (typeof PAGES)[number] | '设置';

export default function App() {
  const [data, setData] = useData();
  const [page, setPage] = useState<Page>('项目总览');
  const [importOpen, setImportOpen] = useState(false);
  const [projectId, setProjectId] = useState(data.projects[0]?.id ?? '');
  const s = data.settings;

  useEffect(() => applyTheme(s.palette, s.pixel), [s.palette, s.pixel]);
  const openProject = (id: string, p: Page) => { setProjectId(id); setPage(p); };
  const props = { data, setData: setData as SetData, projectId, setProjectId };

  return (
    <div className="app">
      <nav className="nav" aria-label="主导航">
        <div className="logo"><i />VibeBoard</div>
        {PAGES.map(p => (
          <button key={p} className={'nav-btn' + (p === page ? ' on' : '')} onClick={() => setPage(p)}>{p}</button>
        ))}
        <div className="nav-foot">
          <button className={'nav-btn' + (page === '设置' ? ' on' : '')} onClick={() => setPage('设置')}>设置</button>
        </div>
      </nav>
      <main className="main">
        {page === '项目总览' && <Overview {...props} open={openProject} importOpen={importOpen} setImportOpen={setImportOpen} />}
        {page === '任务看板' && <Board {...props} />}
        {page === 'Prompt 与上下文' && <Prompts {...props} />}
        {page === 'AI 会话日志' && <Logs {...props} />}
        {page === '设置' && <Settings {...props} />}
      </main>
      {!s.onboarded && <Onboarding data={data} setData={setData as SetData} onDone={(id, imp) => { if (id) setProjectId(id); setPage('项目总览'); if (imp) setImportOpen(true); }} />}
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
