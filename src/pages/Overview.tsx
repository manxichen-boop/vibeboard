import { useEffect, useRef, useState } from 'react';
import type { Data, Project, ProjectType, Status } from '../types';
import type { SetData } from '../App';
import { uid } from '../store';
import { autoStatus, syncLine, syncRepo, mergeSync, ago } from '../github';
import ImportDialog from '../ImportDialog';

const TYPES: ProjectType[] = ['网页', '游戏', '插件', 'App', '工具'];
const STATUSES: Status[] = ['进行中', '想法', '暂停', '已上线'];
const STALE = 2 * 60_000;          // 超过 2 分钟没同步就自动再同步（内容没变时 GitHub 回 304，不占次数）
const INTERVAL = 10 * 60_000;      // 应用开着时每 10 分钟同步一次

interface Props { data: Data; setData: SetData; open: (id: string, page: '任务看板') => void; importOpen: boolean; setImportOpen: (v: boolean) => void }

export default function Overview({ data, setData, open, importOpen, setImportOpen }: Props) {
  const [type, setType] = useState<'全部' | ProjectType>('全部');
  const [st, setSt] = useState<'全部' | Status>('全部');
  const [ai, setAi] = useState('全部');
  const [editing, setEditing] = useState<Project | null>(null);
  const [busy, setBusy] = useState(false);
  const [syncing, setSyncing] = useState<Set<string>>(new Set());
  const dataRef = useRef(data); dataRef.current = data;
  const running = useRef(false);

  const [msg, setMsg] = useState('');
  const syncAll = async (force = false) => {
    if (running.current) return;
    const data = dataRef.current;   // 总是用最新数据，避免定时器拿到旧的
    const targets = data.projects.filter(p => p.repo && (force || !p.sync || Date.now() - new Date(p.sync.checkedAt).getTime() > STALE));
    if (!targets.length) { if (force) setMsg('没有连接仓库的项目'); return; }
    running.current = true;
    setBusy(true); setMsg(''); setSyncing(new Set(targets.map(p => p.id)));
    let ok = 0;
    await Promise.all(targets.map(async p => {
      try {
        const r = await syncRepo(p.repo!, data.settings.token, data.tasks.some(t => t.projectId === p.id && t.source?.startsWith('issue#') && t.col !== 3));
        ok++;
        setData(d => d.projects.some(x => x.id === p.id) ? mergeSync(d, p.id, r) : d);
        setSyncing(s => { const n = new Set(s); n.delete(p.id); return n; });
      } catch (e) {
        const error = (e as Error).message;
        setData(d => ({ ...d, projects: d.projects.map(x => x.id === p.id ? { ...x, sync: { ...(x.sync ?? { pushedAt: '', commits7d: 0, openIssues: 0, url: '' }), checkedAt: new Date().toISOString(), error } } : x) }));
        setSyncing(s => { const n = new Set(s); n.delete(p.id); return n; });
      }
    }));
    setBusy(false); running.current = false;
    if (force) setMsg(`已同步 ${ok} / ${targets.length} 个项目：提交、issue、CLAUDE.md 和 TODO.md`);
  };
  // 打开页面时自动同步超过 30 分钟没更新的项目
  const repoKey = data.projects.map(p => p.id + ':' + (p.repo ?? '')).join('|');
  useEffect(() => { syncAll(); /* eslint-disable-next-line */ }, [repoKey]);
  // 回到应用窗口时、以及开着时每 10 分钟，自动同步
  useEffect(() => {
    const onVisible = () => { if (document.visibilityState === 'visible') syncAll(); };
    document.addEventListener('visibilitychange', onVisible);
    const timer = setInterval(() => syncAll(), INTERVAL);
    return () => { document.removeEventListener('visibilitychange', onVisible); clearInterval(timer); };
    // eslint-disable-next-line
  }, []);

  const progress = (id: string) => {
    const ts = data.tasks.filter(t => t.projectId === id);
    return { done: ts.filter(t => t.col === 3).length, total: ts.length };
  };
  const all = data.projects.map(p => ({ ...p, status: autoStatus(p) }));
  const aiAll = [...new Set(all.flatMap(p => p.aiTools ?? []))];
  const vis = all.filter(p => (st === '全部' || p.status === st) && (ai === '全部' || (ai === '未识别' ? !p.aiTools?.length : p.aiTools?.includes(ai))));
  const groups = (type === '全部' ? TYPES : [type]).map(n => ({ n, items: vis.filter(p => p.type === n) })).filter(g => g.items.length);
  const lastSync = data.projects.map(p => p.sync?.checkedAt).filter(Boolean).sort().pop();

  const save = (p: Project) => {
    setData(d => ({ ...d, projects: d.projects.some(x => x.id === p.id) ? d.projects.map(x => x.id === p.id ? p : x) : [...d.projects, p] }));
    setEditing(null);
  };
  const remove = (id: string) => {
    if (!confirm('删除这个项目和它的任务、Prompt、日志？')) return;
    setData(d => ({ ...d, projects: d.projects.filter(p => p.id !== id), tasks: d.tasks.filter(t => t.projectId !== id), prompts: d.prompts.filter(t => t.projectId !== id), logs: d.logs.filter(t => t.projectId !== id) }));
  };

  return (
    <>
      <div className="head">
        <div>
          <h1>我的项目</h1>
          <p className="sub">{all.length} 个项目 · {all.filter(p => p.status === '进行中').length} 个进行中{lastSync ? ` · GitHub 同步于 ${ago(lastSync)}` : ''}</p>
        </div>
        <div className="row">
          <button className="btn" onClick={() => setImportOpen(true)}>从 GitHub 导入</button>
          <button className="btn" disabled={busy} onClick={() => syncAll(true)}>{busy ? '同步中…' : '一键同步全部'}</button>
          <button className="btn primary" onClick={() => setEditing({ id: uid(), name: '', type: '网页', status: '想法', desc: '', stack: [], next: '' })}>+ 新建项目</button>
        </div>
      </div>

      {msg && <p className="sub" role="status" style={{ margin: 0 }}>{msg}</p>}
      {importOpen && <ImportDialog data={data} setData={setData} onClose={() => setImportOpen(false)} />}
      {editing && <ProjectForm p={editing} onSave={save} onCancel={() => setEditing(null)} />}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="row" role="group" aria-label="按类型筛选">
          {(['全部', ...TYPES] as const).map(l => (
            <button key={l} className={'pill' + (l === type ? ' on' : '')} onClick={() => setType(l)}>
              {l} <span style={{ opacity: 0.6 }}>{l === '全部' ? all.length : all.filter(p => p.type === l).length}</span>
            </button>
          ))}
        </div>
        <div className="row" role="group" aria-label="按状态筛选" style={{ gap: 16 }}>
          {(['全部', ...STATUSES] as const).map(l => (
            <button key={l} className={'tab' + (l === st ? ' on' : '')} onClick={() => setSt(l)}>{l}</button>
          ))}
        </div>
        {aiAll.length > 0 && (
          <div className="row" role="group" aria-label="按 AI 工具筛选" style={{ gap: 8 }}>
            <span className="sub" style={{ margin: 0 }}>AI 工具</span>
            {['全部', ...aiAll, '未识别'].map(l => (
              <button key={l} className={'pill small' + (l === ai ? ' on' : '')} onClick={() => setAi(l)}>{l}</button>
            ))}
          </div>
        )}
      </div>

      {!groups.length && <div className="empty">没有符合条件的项目。点「新建项目」开始吧。</div>}
      {groups.map(g => (
        <section key={g.n} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h2>{g.n}<small>{g.items.length}</small></h2>
          <div className="grid">
            {g.items.map(p => {
              const pr = progress(p.id);
              const next = p.next || data.tasks.find(t => t.projectId === p.id && t.col < 3)?.title;
              return (
                <article className="card" key={p.id}>
                  <div className="row" style={{ justifyContent: 'space-between' }}>
                    <h3>{p.name}</h3>
                    <span className={'badge s-' + p.status}>{p.status}</span>
                  </div>
                  {p.desc && <p className="desc">{p.desc}</p>}
                  <div className="row" style={{ gap: 6 }}>
                    {p.aiTools?.map(t => <span className="chip ai" key={t}>{t}</span>)}
                    {p.stack.map(s => <span className="chip" key={s}>{s}</span>)}
                  </div>
                  <div>
                    <div className="meta"><span>进度</span><span>{pr.done} / {pr.total} 任务</span></div>
                    <div className="track"><div style={{ width: pr.total ? `${(pr.done / pr.total) * 100}%` : 0 }} /></div>
                  </div>
                  <div className="sync"><span className={'dot' + (syncing.has(p.id) ? ' busy' : p.sync?.error || !p.repo ? ' warn' : '')} />
                    {syncing.has(p.id) ? '正在同步…' : <>
                    {p.sync?.url ? <a href={p.sync.url} target="_blank" rel="noreferrer" style={{ color: 'inherit' }}>{syncLine(p)}</a> : syncLine(p)}</>}
                  </div>
                  {next && <div className="next"><b>下一步</b>{next}</div>}
                  <div className="row">
                    <button className="btn small" onClick={() => open(p.id, '任务看板')}>看板</button>
                    <button className="btn small" onClick={() => setEditing(data.projects.find(x => x.id === p.id)!)}>编辑</button>
                    <button className="btn small" onClick={() => remove(p.id)}>删除</button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      ))}
    </>
  );
}

function ProjectForm({ p, onSave, onCancel }: { p: Project; onSave: (p: Project) => void; onCancel: () => void }) {
  const [f, setF] = useState({ ...p, stackText: p.stack.join(', ') });
  const set = (k: string, v: string) => setF(o => ({ ...o, [k]: v }));
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.name.trim()) return;
    const repo = f.repo?.trim().replace(/^https?:\/\/github\.com\//, '').replace(/\.git$|\/$/g, '') || undefined;
    const { stackText, ...rest } = f;
    onSave({ ...rest, typeLocked: p.typeLocked || f.type !== p.type || !p.name, name: f.name.trim(), repo, sync: repo === p.repo ? p.sync : undefined, stack: stackText.split(/[,，]/).map(s => s.trim()).filter(Boolean) });
  };
  return (
    <form className="card" onSubmit={submit}>
      <h3>{p.name ? '编辑项目' : '新建项目'}</h3>
      <div className="form">
        <label className="field">名称<input value={f.name} onChange={e => set('name', e.target.value)} required /></label>
        <label className="field">类型<select value={f.type} onChange={e => set('type', e.target.value)}>{TYPES.map(t => <option key={t}>{t}</option>)}</select></label>
        <label className="field">状态<select value={f.status} onChange={e => set('status', e.target.value)}>{STATUSES.map(t => <option key={t}>{t}</option>)}</select></label>
        <label className="field">GitHub 仓库<input value={f.repo ?? ''} placeholder="owner/name 或仓库链接" onChange={e => set('repo', e.target.value)} /></label>
        <label className="field wide">描述<input value={f.desc} onChange={e => set('desc', e.target.value)} /></label>
        <label className="field">技术栈（逗号分隔）<input value={f.stackText} onChange={e => set('stackText', e.target.value)} /></label>
        <label className="field">下一步<input value={f.next} onChange={e => set('next', e.target.value)} /></label>
      </div>
      <div className="row"><button className="btn primary" type="submit">保存</button><button className="btn" type="button" onClick={onCancel}>取消</button></div>
    </form>
  );
}
