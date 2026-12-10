import { useState } from 'react';
import type { Data, Prompt } from '../types';
import { ProjectPicker, type SetData } from '../App';
import { uid } from '../store';

const KINDS: Prompt['kind'][] = ['项目规则', '关键决策', 'Prompt'];
interface Props { data: Data; setData: SetData; projectId: string; setProjectId: (id: string) => void }

export default function Prompts({ data, setData, projectId, setProjectId }: Props) {
  const [sel, setSel] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [edit, setEdit] = useState<Prompt | null>(null);
  const [copied, setCopied] = useState(false);
  if (!data.projects.length) return <div className="empty">先在「项目总览」新建一个项目。</div>;

  const list = data.prompts.filter(p => p.projectId === projectId && (p.title + p.body).toLowerCase().includes(q.toLowerCase()));
  const cur = list.find(p => p.id === sel) ?? list[0];
  const save = (p: Prompt) => {
    setData(d => ({ ...d, prompts: d.prompts.some(x => x.id === p.id) ? d.prompts.map(x => x.id === p.id ? p : x) : [...d.prompts, p] }));
    setSel(p.id); setEdit(null);
  };
  const copy = async (p: Prompt) => {
    try { await navigator.clipboard.writeText(p.body); } catch { /* 浏览器不允许时忽略 */ }
    setData(d => ({ ...d, prompts: d.prompts.map(x => x.id === p.id ? { ...x, uses: x.uses + 1 } : x) }));
    setCopied(true); setTimeout(() => setCopied(false), 1500);
  };

  return (
    <>
      <div className="head">
        <div>
          <ProjectPicker data={data} projectId={projectId} setProjectId={setProjectId} />
          <h1 style={{ marginTop: 8 }}>Prompt 与上下文</h1>
          <p className="sub">项目规则、关键决策、好用的 prompt，一键复制给 AI。</p>
        </div>
        <button className="btn primary" onClick={() => setEdit({ id: uid(), projectId, kind: 'Prompt', title: '', body: '', uses: 0 })}>+ 新建</button>
      </div>
      {edit && <PromptForm p={edit} onSave={save} onCancel={() => setEdit(null)} />}
      <div className="split">
        <div className="list">
          <label className="field">搜索<input value={q} onChange={e => setQ(e.target.value)} placeholder="标题或内容" /></label>
          {list.map(p => (
            <button key={p.id} className={'item' + (p.id === cur?.id ? ' on' : '')} onClick={() => setSel(p.id)}>
              <small>{p.kind}</small><b>{p.title}</b>
            </button>
          ))}
          {!list.length && <div className="empty">还没有内容</div>}
        </div>
        {cur && (
          <article className="card detail">
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <div><div className="sub" style={{ margin: 0 }}>{cur.kind} · 复制过 {cur.uses} 次</div><h2 style={{ marginTop: 4, fontSize: 22 }}>{cur.title}</h2></div>
              <div className="row">
                <button className="btn small" onClick={() => setEdit(cur)}>编辑</button>
                <button className="btn small" onClick={() => confirm('删除这一条？') && setData(d => ({ ...d, prompts: d.prompts.filter(x => x.id !== cur.id) }))}>删除</button>
                <button className="btn primary" onClick={() => copy(cur)}>{copied ? '已复制' : '复制给 AI'}</button>
              </div>
            </div>
            <pre className="code">{cur.body}</pre>
          </article>
        )}
      </div>
    </>
  );
}

function PromptForm({ p, onSave, onCancel }: { p: Prompt; onSave: (p: Prompt) => void; onCancel: () => void }) {
  const [f, setF] = useState(p);
  return (
    <form className="card" onSubmit={e => { e.preventDefault(); if (f.title.trim()) onSave(f); }}>
      <div className="form">
        <label className="field">标题<input value={f.title} onChange={e => setF({ ...f, title: e.target.value })} required /></label>
        <label className="field">类型<select value={f.kind} onChange={e => setF({ ...f, kind: e.target.value as Prompt['kind'] })}>{KINDS.map(k => <option key={k}>{k}</option>)}</select></label>
        <label className="field wide">内容<textarea value={f.body} onChange={e => setF({ ...f, body: e.target.value })} /></label>
      </div>
      <div className="row"><button className="btn primary" type="submit">保存</button><button className="btn" type="button" onClick={onCancel}>取消</button></div>
    </form>
  );
}
