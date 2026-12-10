import { useState } from 'react';
import type { Column, Data, Task } from '../types';
import { ProjectPicker, type SetData } from '../App';
import { uid } from '../store';

const COLS = ['待办', '进行中', '让 AI 修', '完成'];
interface Props { data: Data; setData: SetData; projectId: string; setProjectId: (id: string) => void }

export default function Board({ data, setData, projectId, setProjectId }: Props) {
  const [title, setTitle] = useState('');
  const [tag, setTag] = useState<Task['tag']>('功能');
  if (!data.projects.length) return <div className="empty">先在「项目总览」新建一个项目。</div>;

  const tasks = data.tasks.filter(t => t.projectId === projectId);
  const update = (fn: (ts: Task[]) => Task[]) => setData(d => ({ ...d, tasks: fn(d.tasks) }));
  const move = (id: string, dir: number) => update(ts => ts.map(t => t.id === id ? { ...t, col: Math.max(0, Math.min(3, t.col + dir)) as Column } : t));
  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    update(ts => [...ts, { id: uid(), projectId, title: title.trim(), tag, col: 0 }]);
    setTitle('');
  };

  return (
    <>
      <div className="head">
        <div><ProjectPicker data={data} projectId={projectId} setProjectId={setProjectId} /><h1 style={{ marginTop: 8 }}>任务看板</h1></div>
        <form className="row" onSubmit={add}>
          <label className="field" style={{ minWidth: 240 }}><span className="sr">新任务</span><input value={title} onChange={e => setTitle(e.target.value)} placeholder="新任务…" /></label>
          <label className="field"><span className="sr">类型</span><select value={tag} onChange={e => setTag(e.target.value as Task['tag'])}><option>功能</option><option>UI</option><option>Bug</option></select></label>
          <button className="btn primary" type="submit">添加</button>
        </form>
      </div>
      <div className="board">
        {COLS.map((name, i) => {
          const items = tasks.filter(t => t.col === i);
          return (
            <section className="col" key={name}>
              <h2 style={{ margin: '0 4px', fontSize: 15 }}>{name}<small>{items.length}</small></h2>
              {items.map(t => (
                <div className="task" key={t.id}>
                  <div style={{ fontSize: 14, fontWeight: 500 }}>{t.title}</div>
                  <div className="row" style={{ justifyContent: 'space-between', fontSize: 12 }}>
                    <span className={'t-' + t.tag}>● {t.tag}</span>
                    <span className="row" style={{ gap: 4 }}>
                      <button className="btn small" aria-label="移到上一列" onClick={() => move(t.id, -1)}>←</button>
                      <button className="btn small" aria-label="移到下一列" onClick={() => move(t.id, 1)}>→</button>
                      <button className="btn small" aria-label="删除任务" onClick={() => update(ts => ts.filter(x => x.id !== t.id))}>✕</button>
                    </span>
                  </div>
                </div>
              ))}
            </section>
          );
        })}
      </div>
    </>
  );
}
