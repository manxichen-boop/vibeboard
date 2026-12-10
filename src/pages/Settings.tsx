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
        <p className="desc">公开仓库不填 token 也能同步，但每小时只能请求 60 次。项目多了可以填一个 token（建一个不勾选任何权限的 token 就够读公开仓库），它只保存在这台电脑的浏览器里，导出备份时不会带上。</p>
        <label className="field" style={{ maxWidth: 420 }}>GitHub 用户名（一键导入用）
          <input value={s.ghUser} placeholder="例如 manxichen-boop" onChange={e => set({ ghUser: e.target.value.trim() })} />
        </label>
        <label className="field" style={{ maxWidth: 420 }}>GitHub token
          <input type="password" value={s.token} placeholder="ghp_…" onChange={e => set({ token: e.target.value.trim() })} />
        </label>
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
