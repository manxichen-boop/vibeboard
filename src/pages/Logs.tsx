import { useState } from 'react';
import type { Data, Log } from '../types';
import { ProjectPicker, type SetData } from '../App';
import { uid } from '../store';

const RESULTS: Log['result'][] = ['成功', '部分成功', '回滚'];
interface Props { data: Data; setData: SetData; projectId: string; setProjectId: (id: string) => void }

export default function Logs({ data, setData, projectId, setProjectId }: Props) {
  const blank = (): Log => ({ id: uid(), projectId, date: new Date().toISOString().slice(0, 16), tool: 'Claude Code', result: '成功', commit: '', goal: '', note: '' });
  const [f, setF] = useState<Log | null>(null);
  if (!data.projects.length) return <div className="empty">先在「项目总览」新建一个项目。</div>;
  const logs = data.logs.filter(l => l.projectId === projectId).sort((a, b) => b.date.localeCompare(a.date));
  const repo = data.projects.find(p => p.id === projectId)?.repo;

  return (
    <>
      <div className="head">
        <div>
          <ProjectPicker data={data} projectId={projectId} setProjectId={setProjectId} />
          <h1 style={{ marginTop: 8 }}>AI 会话日志</h1>
          <p className="sub">每次和 AI 改了什么、用的哪个工具、有没有引入新 bug。</p>
        </div>
        <button className="btn primary" onClick={() => setF(blank())}>+ 记录一次会话</button>
      </div>
      {f && (
        <form className="card" onSubmit={e => { e.preventDefault(); if (!f.goal.trim()) return; setData(d => ({ ...d, logs: [...d.logs, { ...f, projectId }] })); setF(null); }}>
          <div className="form">
            <label className="field wide">这次想让 AI 做什么<input value={f.goal} onChange={e => setF({ ...f, goal: e.target.value })} required /></label>
            <label className="field">时间<input type="datetime-local" value={f.date} onChange={e => setF({ ...f, date: e.target.value })} /></label>
            <label className="field">工具<input value={f.tool} onChange={e => setF({ ...f, tool: e.target.value })} list="tools" /></label>
            <datalist id="tools"><option>Claude Code</option><option>Cursor</option><option>v0</option><option>Codex</option><option>Windsurf</option></datalist>
            <label className="field">结果<select value={f.result} onChange={e => setF({ ...f, result: e.target.value as Log['result'] })}>{RESULTS.map(r => <option key={r}>{r}</option>)}</select></label>
            <label className="field">commit<input value={f.commit} onChange={e => setF({ ...f, commit: e.target.value })} placeholder="可选" /></label>
            <label className="field wide">踩坑笔记<input value={f.note} onChange={e => setF({ ...f, note: e.target.value })} /></label>
          </div>
          <div className="row"><button className="btn primary" type="submit">保存</button><button className="btn" type="button" onClick={() => setF(null)}>取消</button></div>
        </form>
      )}
      {!logs.length && <div className="empty">还没有记录。下次让 AI 改完代码后，花 20 秒记一笔。</div>}
      <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 960 }}>
        {logs.map(l => (
          <li className="card" key={l.id}>
            <div className="row" style={{ fontSize: 13, color: 'var(--mute)', gap: 12 }}>
              <b style={{ color: 'var(--text)' }}>{l.date.replace('T', ' ')}</b>
              <span className="chip">{l.tool}</span>
              <b className={'r-' + l.result}>{l.result}</b>
              {l.commit && (repo
                ? <a href={`https://github.com/${repo}/commit/${l.commit}`} target="_blank" rel="noreferrer" style={{ marginLeft: 'auto', fontFamily: 'monospace' }}>{l.commit.slice(0, 7)}</a>
                : <code style={{ marginLeft: 'auto' }}>{l.commit.slice(0, 7)}</code>)}
            </div>
            <div style={{ fontSize: 16, fontWeight: 600 }}>{l.goal}</div>
            {l.note && <div className="desc">{l.note}</div>}
            <div><button className="btn small" onClick={() => setData(d => ({ ...d, logs: d.logs.filter(x => x.id !== l.id) }))}>删除</button></div>
          </li>
        ))}
      </ol>
    </>
  );
}
