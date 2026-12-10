import { useEffect, useState } from 'react';
import type { Data, PaletteId, Settings as S } from '../types';
import type { SetData } from '../App';
import { PALETTES } from '../themes';
import { exportJson } from '../store';

interface Props { data: Data; setData: SetData }

export function PalettePicker({ value, onPick }: { value: PaletteId; onPick: (id: PaletteId) => void }) {
  return (
    <div className="swatches" role="radiogroup" aria-label="配色">
      {(Object.entries(PALETTES) as [PaletteId, (typeof PALETTES)[PaletteId]][]).map(([id, p]) => (
        <button key={id} role="radio" aria-checked={id === value} className={'swatch' + (id === value ? ' on' : '')} onClick={() => onPick(id)}>
          <span className="sw-bar">
            {['bg', 'acc', 'hot', 'pop'].map(k => <i key={k} style={{ background: p.vars[k] }} />)}
          </span>
          {p.name}
        </button>
      ))}
    </div>
  );
}

export function StylePicker({ pixel, onPick }: { pixel: boolean; onPick: (pixel: boolean) => void }) {
  return (
    <div className="row" role="radiogroup" aria-label="界面风格">
      <button role="radio" aria-checked={pixel} className={'pill' + (pixel ? ' on' : '')} onClick={() => onPick(true)}>像素风</button>
      <button role="radio" aria-checked={!pixel} className={'pill' + (!pixel ? ' on' : '')} onClick={() => onPick(false)}>现代</button>
    </div>
  );
}

const NEW_TOKEN_URL = 'https://github.com/settings/tokens/new?scopes=repo&description=VibeBoard';

function TokenGuide() {
  return (
    <details className="guide">
      <summary>怎么获取 GitHub token？（约 1 分钟）</summary>
      <ol>
        <li>点 <a href={NEW_TOKEN_URL} target="_blank" rel="noreferrer">一键打开生成页面</a>（会自动填好名字、勾好读取私有仓库需要的 <b>repo</b> 权限，什么都不用改）。</li>
        <li>拉到页面最下面，点绿色的 <b>Generate token</b>。</li>
        <li>复制以 <code>ghp_</code> 开头的那串字符，粘贴到下面的「GitHub token」框里，下方会自动检测是否连上。</li>
      </ol>
      <p className="desc">
        <b>说明：</b>repo 权限技术上允许改仓库，但 VibeBoard 只会读取，不会改动任何东西。token 只存在这台电脑的浏览器里，不要发给别人；
        不想用了在 <a href="https://github.com/settings/tokens" target="_blank" rel="noreferrer">token 列表</a> 里点 Delete 即可。
      </p>
    </details>
  );
}

type Check = { state: 'idle' | 'checking' | 'ok' | 'bad'; text: string; hint?: string };

// 粘贴 token 后自动检测：属于谁、能看到多少私有仓库，看不到时说清原因
function TokenCheck({ token }: { token: string }) {
  const [c, setC] = useState<Check>({ state: 'idle', text: '' });
  useEffect(() => {
    if (!token) { setC({ state: 'idle', text: '' }); return; }
    let alive = true;
    setC({ state: 'checking', text: '正在检测 token…' });
    const t = setTimeout(async () => {
      const h = { Accept: 'application/vnd.github+json', Authorization: `Bearer ${token}` };
      try {
        const u = await fetch('https://api.github.com/user', { headers: h, cache: 'no-store' });
        if (u.status === 401) { alive && setC({ state: 'bad', text: '✗ token 无效或已过期', hint: '用上面的一键链接重新生成一个，复制时注意完整复制。' }); return; }
        if (!u.ok) { alive && setC({ state: 'bad', text: `✗ 检测失败（GitHub 返回 ${u.status}）`, hint: '稍后再试。' }); return; }
        const user = await u.json();
        const scopes = u.headers.get('x-oauth-scopes');           // 只有经典 token 会返回
        const r = await fetch('https://api.github.com/user/repos?per_page=100&affiliation=owner', { headers: h, cache: 'no-store' });
        const repos = r.ok ? await r.json() : [];
        const priv = repos.filter((x: any) => x.private).length;
        if (!alive) return;
        const text = `✓ 已连接 @${user.login}，能看到 ${repos.length} 个仓库，其中 ${priv} 个私有`;
        if (priv > 0 || user.total_private_repos === 0) {
          setC({ state: 'ok', text, hint: user.total_private_repos === 0 ? '你的账号本来就没有私有仓库。' : undefined });
        } else if (scopes !== null && !scopes.split(',').map(s => s.trim()).includes('repo')) {
          setC({ state: 'bad', text: text.replace('✓', '⚠'), hint: '这个 token 没有 repo 权限，所以看不到私有仓库。用上面的一键链接重新生成一个，repo 会自动勾好。' });
        } else if (scopes === null) {
          setC({ state: 'bad', text: text.replace('✓', '⚠'), hint: '这是 Fine-grained token，它的仓库范围没包含私有仓库。最省事：用上面的一键链接生成经典 token 替换掉它。' });
        } else {
          setC({ state: 'ok', text });
        }
      } catch {
        alive && setC({ state: 'bad', text: '✗ 连不上 GitHub', hint: '检查网络后再试。' });
      }
    }, 500);
    return () => { alive = false; clearTimeout(t); };
  }, [token]);
  if (c.state === 'idle') return null;
  return (
    <div className={'token-check ' + c.state} role="status">
      <div>{c.text}</div>
      {c.hint && <div className="desc">{c.hint}</div>}
    </div>
  );
}

export default function Settings({ data, setData }: Props) {
  const s = data.settings;
  const set = (patch: Partial<S>) => setData(d => ({ ...d, settings: { ...d.settings, ...patch } }));

  const importJson = (file: File) => file.text().then(t => {
    try {
      const d = JSON.parse(t);
      if (!confirm('导入会覆盖当前所有项目、任务、Prompt 和日志，继续吗？')) return;
      setData(old => ({ ...old, ...d, settings: { ...old.settings, ...d.settings, token: old.settings.token } }));
    } catch { alert('这个文件不是有效的 VibeBoard 备份'); }
  });

  const reset = () => {
    if (!confirm('清空所有数据并恢复示例？这一步不能撤销，建议先导出备份。')) return;
    localStorage.removeItem('vibeboard:v1');
    location.reload();
  };

  return (
    <>
      <div className="head"><div><h1>设置</h1><p className="sub">外观、GitHub 同步和数据备份。</p></div></div>

      <section className="card">
        <h3>外观</h3>
        <div className="field">配色</div>
        <PalettePicker value={s.palette} onPick={palette => set({ palette })} />
        <div className="field">风格</div>
        <StylePicker pixel={s.pixel} onPick={pixel => set({ pixel })} />
      </section>

      <section className="card">
        <h3>GitHub 同步</h3>
        <p className="desc">公开仓库不填 token 也能同步，但每小时只能请求 60 次。填了 token 后上限是每小时 5000 次，还能导入和同步私有仓库。token 只保存在这台电脑的浏览器里，导出备份时不会带上。</p>
        <TokenGuide />
        <label className="field" style={{ maxWidth: 420 }}>GitHub 用户名（一键导入用）
          <input value={s.ghUser} placeholder="例如 manxichen-boop" onChange={e => set({ ghUser: e.target.value.trim() })} />
        </label>
        <label className="field" style={{ maxWidth: 420 }}>GitHub token
          <input type="password" value={s.token} placeholder="ghp_…" onChange={e => set({ token: e.target.value.trim() })} />
        </label>
        <TokenCheck token={s.token} />
      </section>

      <section className="card">
        <h3>数据</h3>
        <p className="desc">所有数据只存在这个浏览器里。换电脑或清缓存前，先导出备份。</p>
        <div className="row">
          <button className="btn" onClick={() => exportJson(data)}>导出备份</button>
          <label className="btn" style={{ display: 'inline-flex', alignItems: 'center' }}>
            导入备份<input type="file" accept="application/json" hidden onChange={e => e.target.files?.[0] && importJson(e.target.files[0])} />
          </label>
          <button className="btn" onClick={reset}>清空数据</button>
        </div>
      </section>

      <section className="card">
        <h3>新手引导</h3>
        <div className="row"><button className="btn" onClick={() => set({ onboarded: false })}>重新看一遍</button></div>
      </section>
    </>
  );
}
