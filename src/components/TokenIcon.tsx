import { TokenIconId } from '../types/game';

export const TOKEN_ICON_OPTIONS: { id: TokenIconId; label: string }[] = [
  { id: 'crown', label: 'Vương miện' },
  { id: 'rocket', label: 'Tên lửa' },
  { id: 'car', label: 'Siêu xe' },
  { id: 'ship', label: 'Du thuyền' },
  { id: 'gem', label: 'Kim cương' },
  { id: 'compass', label: 'La bàn' },
  { id: 'flame', label: 'Ngọn lửa' },
  { id: 'star', label: 'Ngôi sao' },
];

export const PLAYER_COLOR_OPTIONS: { hex: string; label: string }[] = [
  { hex: '#f59e0b', label: 'Vàng hổ phách' },
  { hex: '#38bdf8', label: 'Xanh bầu trời' },
  { hex: '#f43f5e', label: 'Đỏ san hô' },
  { hex: '#10b981', label: 'Xanh ngọc' },
  { hex: '#a855f7', label: 'Tím thạch anh' },
];
