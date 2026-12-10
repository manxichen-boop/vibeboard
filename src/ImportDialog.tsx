import { useState } from 'react';
import type { Data, ProjectType } from './types';
import type { SetData } from './App';
import { listRepos, guessType, repoToProject, ago, type RepoInfo } from './github';

const TYPES: ProjectType[] = ['网页', '游戏', '插件', 'App', '工具'];
interface Props { data: Data; setData: SetData; onClose: () => void }

export default function ImportDialog({ data, setData, onClose }: Props) {
  const s = data.settings;
  const [user, setUser] = useState(s.ghUser);
  const [repos, setRepos] = useState<RepoInfo[] | null>(null);
  const [picked, setPicked] = useState<Record<string, ProjectType | null>>({});
  const [err, setErr] = useState('');
  const [changed, setChanged] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const existing = new Set(data.projects.map(p => p.repo?.toLowerCase()));

  const load = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const u = user.trim().replace(/^https?:\/\/github\.com\//, '').replace(/\/.*$/, '');
    if (!u && !s.token) return;
    setLoading(true); setErr('');
    try {
      const list = (await listRepos(u, s.token)).filter(r => !existing.has(r.fullName.toLowerCase()));
      setRepos(list);
      // 默认勾选：不是 fork、没归档、半年内动过的仓库
      setPicked(Object.fromEntries(list.map(r => [r.fullName,
        !r.fork && !r.archived && Date.now() - new Date(r.pushedAt).getTime() < 180 * 86_400_000 ? guessType(r) : null])));
      setData(d => ({ ...d, settings: { ...d.settings, ghUser: u } }));
    } catch (e) { setErr((e as Error).message); }
    setLoading(false);
  };

  const chosen = repos?.filter(r => picked[r.fullName]) ?? [];
  const doImport = () => {
    const projects = chosen.map(r => ({ ...repoToProject(r, picked[r.fullName]!), typeLocked: changed.has(r.fullName) }));
    setData(d => ({
      ...d,
      // 导入真实项目后，去掉还没改过的示例项目
      projects: [...d.projects.filter(p => !(p.id === 'demo' && p.name === '示例项目')), ...projects],
      tasks: d.tasks.filter(t => t.projectId !== 'demo' || d.projects.some(p => p.id === 'demo' && p.name !== '示例项目')),
    }));
    onClose();
  };

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="imp-title" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="card modal" style={{ width: 'min(720px, 100%)' }}>
        <h2 id="imp-title">从 GitHub 一键导入</h2>
        <p className="desc">
          填你的 GitHub 用户名，列出你的公开仓库，勾选要管理的就行。类型是先猜的，导入后第一次同步会看仓库里的文件重新判断（你在这里手动改过的不会被覆盖）。
          {s.token ? ' 已填 token，会同时列出私有仓库。' : ' 想导入私有仓库，先在「设置」里填 token。'}
        </p>
        <form className="row" onSubmit={load}>
          <label className="field" style={{ flex: 1, minWidth: 220 }}>
            <span className="sr">GitHub 用户名</span>
            <input value={user} onChange={e => setUser(e.target.value)} placeholder="GitHub 用户名，例如 manxichen-boop" autoFocus />
          </label>
          <button className="btn primary" type="submit" disabled={loading}>{loading ? '读取中…' : '列出仓库'}</button>
        </form>
        {err && <p className="sub" role="alert" style={{ color: 'var(--hot)', margin: 0 }}>{err}</p>}

        {repos && (repos.length === 0
          ? <div className="empty">没有可导入的新仓库（已经导入过的不会再列出）。</div>
          : <>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <span className="sub" style={{ margin: 0 }}>{repos.length} 个仓库，已选 {chosen.length} 个</span>
              <span className="row">
                <button className="btn small" onClick={() => setPicked(Object.fromEntries(repos.map(r => [r.fullName, guessType(r)])))}>全选</button>
                <button className="btn small" onClick={() => setPicked({})}>全不选</button>
              </span>
            </div>
            <ul className="repo-list">
              {repos.map(r => {
                const on = !!picked[r.fullName];
                return (
                  <li key={r.fullName} className={on ? 'on' : ''}>
                    <label className="repo-main">
                      <input type="checkbox" checked={on} onChange={e => setPicked(p => ({ ...p, [r.fullName]: e.target.checked ? guessType(r) : null }))} />
                      <span>
                        <b>{r.name}</b>
                        {r.isPrivate && <span className="chip" style={{ marginLeft: 6 }}>私有</span>}
                        {r.fork && <span className="chip" style={{ marginLeft: 6 }}>fork</span>}
                        <span className="desc clamp" style={{ fontSize: 12 }}>{[r.language, `${ago(r.pushedAt)}更新`, r.desc].filter(Boolean).join(' · ')}</span>
                      </span>
                    </label>
                    {on && (
                      <select aria-label={`${r.name} 的类型`} value={picked[r.fullName]!} onChange={e => { setPicked(p => ({ ...p, [r.fullName]: e.target.value as ProjectType })); setChanged(c => new Set(c).add(r.fullName)); }}>
                        {TYPES.map(t => <option key={t}>{t}</option>)}
                      </select>
                    )}
                  </li>
                );
              })}
            </ul>
          </>)}

        <div className="row" style={{ justifyContent: 'space-between' }}>
          <button className="btn" onClick={onClose}>取消</button>
          <button className="btn primary" disabled={!chosen.length} onClick={doImport}>导入 {chosen.length} 个项目</button>
        </div>
      </div>
    </div>
  );
}
