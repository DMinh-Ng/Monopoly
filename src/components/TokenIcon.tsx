import React from 'react';
import {
  Car,
  Compass,
  Crown,
  Flame,
  Gem,
  Rocket,
  Ship,
  Star,
} from 'lucide-react';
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
  { hex: '#fb7185', label: 'Hồng phấn' },
];

interface TokenIconProps {
  icon: TokenIconId;
  className?: string;
}

export const TokenIcon: React.FC<TokenIconProps> = ({
  icon,
  className = 'w-4 h-4',
}) => {
  switch (icon) {
    case 'crown':
      return <Crown className={className} />;
    case 'rocket':
      return <Rocket className={className} />;
    case 'car':
      return <Car className={className} />;
    case 'ship':
      return <Ship className={className} />;
    case 'gem':
      return <Gem className={className} />;
    case 'compass':
      return <Compass className={className} />;
    case 'flame':
      return <Flame className={className} />;
    case 'star':
      return <Star className={className} />;
  }
};
