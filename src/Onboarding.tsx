import { useState } from 'react';
import type { Data } from './types';
import type { SetData } from './App';
import { PalettePicker, StylePicker } from './pages/Settings';
import { uid } from './store';

interface Props { data: Data; setData: SetData; onDone: (projectId?: string, openImport?: boolean) => void }

const TOUR = [
  ['项目总览', '所有项目按类型分组，连上 GitHub 后自动显示最近提交，很久没动的项目会自动标成「暂停」。'],
  ['任务看板', '待办 → 进行中 → 让 AI 修 → 完成，用箭头把任务往前推。完成的任务会算进项目进度。'],
  ['Prompt 与上下文', '存下项目规则、关键决策和好用的 prompt，下次开新对话时一键复制给 AI。'],
  ['AI 会话日志', '每次让 AI 改完代码，花 20 秒记一笔：做了什么、结果如何、踩了什么坑。'],
];

export default function Onboarding({ data, setData, onDone }: Props) {
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [repo, setRepo] = useState('');
  const s = data.settings;
  const set = (patch: Partial<typeof s>) => setData(d => ({ ...d, settings: { ...d.settings, ...patch } }));

  const finish = (openImport = false) => {
    let id: string | undefined;
    if (name.trim()) {
      id = uid();
      const r = repo.trim().replace(/^https?:\/\/github\.com\//, '').replace(/\.git$|\/$/g, '') || undefined;
      setData(d => ({
        ...d,
        // 用户建了自己的项目，就把示例项目和它的内容去掉
        projects: [...d.projects.filter(p => p.id !== 'demo'), { id: id!, name: name.trim(), type: '网页', status: '进行中', desc: '', stack: [], repo: r, next: '' }],
        tasks: d.tasks.filter(t => t.projectId !== 'demo'),
        prompts: d.prompts.map(p => p.projectId === 'demo' ? { ...p, projectId: id! } : p),
        logs: d.logs.filter(l => l.projectId !== 'demo'),
      }));
    }
    set({ onboarded: true });
    onDone(id, openImport);
  };

  const steps = [
    <>
      <h2 id="ob-title">欢迎来到 VibeBoard</h2>
      <p className="desc">给 vibecoder 的项目管理工具：一处管好你所有用 AI 写的项目。数据只存在你的浏览器里，不用注册。</p>
      <p className="desc">接下来 3 步，1 分钟搞定。</p>
    </>,
    <>
      <h2 id="ob-title">选一个你喜欢的样子</h2>
      <p className="desc">随时可以在「设置」里改。</p>
      <PalettePicker value={s.palette} onPick={palette => set({ palette })} />
      <StylePicker pixel={s.pixel} onPick={pixel => set({ pixel })} />
    </>,
    <>
      <h2 id="ob-title">添加你的项目</h2>
      <p className="desc">最快的方式：一键导入你 GitHub 上的所有仓库，之后提交、issue、CLAUDE.md、TODO.md 都会自动同步。</p>
      <button className="btn primary" onClick={() => finish(true)}>从 GitHub 一键导入</button>
      <p className="desc">或者先手动加一个：</p>
      <div className="form">
        <label className="field">项目名称<input value={name} onChange={e => setName(e.target.value)} placeholder="例如：PiggyFlow" autoFocus /></label>
        <label className="field">GitHub 仓库（可选）<input value={repo} onChange={e => setRepo(e.target.value)} placeholder="owner/name 或仓库链接" /></label>
      </div>
    </>,
    <>
      <h2 id="ob-title">四个页面，各管一件事</h2>
      <ol className="tour">
        {TOUR.map(([t, d]) => <li key={t}><b>{t}</b><span className="desc">{d}</span></li>)}
      </ol>
      <p className="desc">想装成桌面应用？用 Chrome 或 Edge 点地址栏右侧的「安装」图标。</p>
    </>,
  ];
  const last = step === steps.length - 1;

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="ob-title">
      <div className="card modal">
        <div className="dots" aria-label={`第 ${step + 1} 步，共 ${steps.length} 步`}>
          {steps.map((_, i) => <i key={i} className={i <= step ? 'on' : ''} />)}
        </div>
        {steps[step]}
        <div className="row" style={{ justifyContent: 'space-between', marginTop: 8 }}>
          <button className="btn" onClick={() => step ? setStep(step - 1) : finish()}>{step ? '上一步' : '跳过引导'}</button>
          <button className="btn primary" onClick={() => last ? finish() : setStep(step + 1)}>{last ? '开始使用' : step === 2 && !name.trim() ? '先跳过' : '下一步'}</button>
        </div>
      </div>
    </div>
  );
}
