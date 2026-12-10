import type { PaletteId } from './types';

// 每套配色：bg 底色 / side 侧栏 / surf 卡片 / line 边框 / text 正文 / mute 次要文字
// acc 主色（按钮、进度）/ accText 主色上的文字 / hot 点缀 1 / pop 点缀 2
export interface Palette {
  name: string;
  vars: Record<string, string>;
}

export const PALETTES: Record<PaletteId, Palette> = {
  sapphire: {
    name: '宝石蓝',
    vars: {
      bg: '#08090F', side: '#04050A', surf: '#11131F', line: '#222842',
      text: '#EEF0F8', mute: '#8C93AD', acc: '#0F52BA', accText: '#FFFFFF',
      hot: '#FF8A3D', pop: '#B6FF3B', sideText: '#EEF0F8', sideMute: '#8C93AD',
    },
  },
  amber: {
    name: '暖橙',
    vars: {
      bg: '#F7EDE0', side: '#4A4A4A', surf: '#FFF9F1', line: '#E6D0B4',
      text: '#2B2424', mute: '#6E5856', acc: '#FF9A0B', accText: '#2B2424',
      hot: '#A88482', pop: '#4A4A4A', sideText: '#FFF4E6', sideMute: '#ECCEA8',
    },
  },
  seasalt: {
    name: '海盐',
    vars: {
      bg: '#FFF6D6', side: '#2E4560', surf: '#FFFDF5', line: '#CFE3DC',
      text: '#1F2A36', mute: '#56677A', acc: '#F37321', accText: '#1A1A1A',
      hot: '#8EA8C3', pop: '#B3D8CE', sideText: '#FFF6D6', sideMute: '#B3D8CE',
    },
  },
  forest: {
    name: '森林',
    vars: {
      bg: '#121D00', side: '#0A1200', surf: '#22350A', line: '#3A5F00',
      text: '#F5F1DC', mute: '#BDB78C', acc: '#DBB51B', accText: '#121D00',
      hot: '#FF661A', pop: '#FC3A1A', sideText: '#F5F1DC', sideMute: '#BDB78C',
    },
  },
};

export function applyTheme(id: PaletteId, pixel: boolean) {
  const root = document.documentElement;
  for (const [k, v] of Object.entries(PALETTES[id].vars)) root.style.setProperty(`--${k}`, v);
  root.dataset.pixel = pixel ? '1' : '0';
}
