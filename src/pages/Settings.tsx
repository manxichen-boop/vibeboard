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

function TokenGuide() {
  const link = (href: string, text: string) => <a href={href} target="_blank" rel="noreferrer">{text}</a>;
  return (
    <details className="guide">
      <summary>怎么获取 GitHub token？（约 2 分钟）</summary>
      <ol>
        <li>登录 GitHub，打开 {link('https://github.com/settings/personal-access-tokens/new', '新建 Fine-grained token 页面')}，点链接最快。<br />也可以手动找：点右上角头像 → 菜单里的 <b>Settings</b> → 左边栏<b>拉到最底部</b>点 <b>Developer settings</b> → 左边点 <b>Personal access tokens</b> 展开，选 <b>Fine-grained tokens</b> → 右上角 <b>Generate new token</b>。</li>
        <li><b>Token name</b> 填 <code>VibeBoard</code>；<b>Expiration</b> 选 90 天或更长，过期后按同样步骤再建一个。</li>
        <li>
          <b>Repository access</b> 二选一：
          <ul>
            <li>只管公开仓库：选 <b>Public repositories</b>，下面的权限都不用改。</li>
            <li>也要私有仓库：选 <b>All repositories</b>（或 Only select repositories 挑几个），再在 <b>Repository permissions</b> 里把 <b>Contents</b> 和 <b>Issues</b> 都设为 <b>Read-only</b>。</li>
          </ul>
        </li>
        <li>拉到最下面点 <b>Generate token</b>。</li>
        <li>马上复制以 <code>github_pat_</code> 开头的那串字符，粘贴到下面的「GitHub token」框里。离开那个页面后就看不到了，丢了只能重新建。</li>
      </ol>
      <p className="desc">
        <b>安全提示：</b>这个 token 只有读取权限，VibeBoard 不会改你仓库里的任何东西。不要把 token 发给别人或提交到代码里；
        不想用了可以在 {link('https://github.com/settings/personal-access-tokens', 'token 列表')} 里随时删掉。
      </p>
    </details>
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
          <input type="password" value={s.token} placeholder="github_pat_… 或 ghp_…" onChange={e => set({ token: e.target.value.trim() })} />
        </label>
        {s.token && !/^(github_pat_|ghp_)/.test(s.token) && <p className="sub" role="alert" style={{ color: 'var(--hot)', margin: 0 }}>这看起来不像 GitHub token，它通常以 github_pat_ 或 ghp_ 开头。</p>}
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
