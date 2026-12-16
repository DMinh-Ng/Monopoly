import {
  CardDeckType,
  CardDefinition,
  ColorGroup,
  MapId,
  TileDefinition,
} from '../types/game';

export const BOARD_LENGTH = 32;

export const COLOR_GROUP_META: Record<
  ColorGroup,
  { label: string; hex: string; lightHex: string }
> = {
  green: { label: 'Xanh lá', hex: '#22c55e', lightHex: '#4ade80' },
  teal: { label: 'Xanh ngọc', hex: '#14b8a6', lightHex: '#2dd4bf' },
  pink: { label: 'Hồng', hex: '#ec4899', lightHex: '#f472b6' },
  lightblue: { label: 'Xanh dương', hex: '#0ea5e9', lightHex: '#38bdf8' },
  magenta: { label: 'Hồng Tím', hex: '#d946ef', lightHex: '#e879f9' },
  purple: { label: 'Tím', hex: '#7c3aed', lightHex: '#a78bfa' },
  orange: { label: 'Cam', hex: '#f97316', lightHex: '#fb923c' },
  red: { label: 'Đỏ', hex: '#ef4444', lightHex: '#f87171' },
};

export const COLOR_GROUP_ORDER: ColorGroup[] = [
  'green',
  'teal',
  'pink',
  'lightblue',
  'magenta',
  'purple',
  'orange',
  'red',
];

// 360mobi 10M economy ratios
// Build costs per tier: [Nhà 1, Nhà 2, Nhà 3, Kỳ Quan]
export const BUILD_COST_RATIOS: [number, number, number, number] = [
  0.4, 1.2, 2.0, 2.0,
];

// Rents: [Đất trống, Nhà 1, Nhà 2, Nhà 3, Kỳ Quan]
export const RENT_RATIOS: [number, number, number, number, number] = [
  0.3, 1.0, 3.0, 6.4, 9.4,
];

function roundTen(v: number): number {
  return Math.round(v / 10) * 10;
}

function cityTile(
  id: number,
  name: string,
  shortName: string,
  group: ColorGroup,
  price: number,
): TileDefinition {
  const buildCosts = BUILD_COST_RATIOS.map((r) => roundTen(price * r)) as [
    number,
    number,
    number,
    number,
  ];
  return {
    id,
    name,
    shortName,
    type: 'property',
    group,
    price,
    rents: RENT_RATIOS.map((r) => roundTen(price * r)) as [
      number,
      number,
      number,
      number,
      number,
    ],
    buildCosts,
    houseCost: buildCosts[0],
    landmarkCost: buildCosts[3],
  };
}

function beachTile(
  id: number,
  name: string,
  shortName: string,
  price: number,
): TileDefinition {
  return {
    id,
    name,
    shortName,
    type: 'beach',
    price,
  };
}

/**
 * 32-tile 360mobi board (0..31) — 10M Economy, 8 clean single-edge color groups:
 * Edge 1 (0..8):  green [1,3], teal [5,6,7], beach 4 (400K), community 2
 * Edge 2 (8..16): pink [9,10,11], lightblue [13,15], beach 14 (500K), chance 12
 * Edge 3 (16..24): magenta [17,19], purple [21,22,23], beach 18 (600K), chance 20
 * Edge 4 (24..0): orange [26,27], red [29,31], beach 25 (800K), chance 28, tax 30 (800K)
 */
export const MAP_VN_TILES: TileDefinition[] = [
  { id: 0, name: 'Xuất Phát', shortName: 'XUẤT PHÁT', type: 'go' },
  cityTile(1, 'Bạc Liêu', 'Bạc Liêu', 'green', 260),
  { id: 2, name: 'Khí Vận', shortName: 'Khí Vận', type: 'community' },
  cityTile(3, 'Hội An', 'Hội An', 'green', 280),
  beachTile(4, 'Côn Đảo', 'Côn Đảo', 400),
  cityTile(5, 'Bình Dương', 'B. Dương', 'teal', 320),
  cityTile(6, 'Thái Bình', 'Thái Bình', 'teal', 340),
  cityTile(7, 'Nam Định', 'Nam Định', 'teal', 360),

  { id: 8, name: 'Hoang Đảo', shortName: 'HOANG ĐẢO', type: 'jail' },
  cityTile(9, 'Đà Lạt', 'Đà Lạt', 'pink', 420),
  cityTile(10, 'Vũng Tàu', 'Vũng Tàu', 'pink', 460),
  cityTile(11, 'Quy Nhơn', 'Quy Nhơn', 'pink', 500),
  { id: 12, name: 'Cơ Hội', shortName: 'Cơ Hội', type: 'chance' },
  cityTile(13, 'Tây Nguyên', 'Tây Nguyên', 'lightblue', 560),
  beachTile(14, 'Hạ Long', 'Hạ Long', 500),
  cityTile(15, 'Ninh Bình', 'Ninh Bình', 'lightblue', 600),

  { id: 16, name: 'Triển Lãm', shortName: 'TRIỂN LÃM', type: 'worldcup' },
  cityTile(17, 'Nha Trang', 'Nha Trang', 'magenta', 660),
  beachTile(18, 'Sa Pa', 'Sa Pa', 600),
  cityTile(19, 'Phan Thiết', 'Phan Thiết', 'magenta', 700),
  { id: 20, name: 'Cơ Hội', shortName: 'Cơ Hội', type: 'chance' },
  cityTile(21, 'Vinh', 'Vinh', 'purple', 760),
  cityTile(22, 'Cần Thơ', 'Cần Thơ', 'purple', 800),
  cityTile(23, 'Huế', 'Huế', 'purple', 840),

  { id: 24, name: 'Bến Xe', shortName: 'BẾN XE', type: 'travel' },
  beachTile(25, 'Phú Quốc', 'Phú Quốc', 800),
  cityTile(26, 'Hải Phòng', 'Hải Phòng', 'orange', 900),
  cityTile(27, 'Đà Nẵng', 'Đà Nẵng', 'orange', 940),
  { id: 28, name: 'Cơ Hội', shortName: 'Cơ Hội', type: 'chance' },
  cityTile(29, 'Hà Nội', 'Hà Nội', 'red', 1000),
  { id: 30, name: 'Thuế', shortName: 'Thuế', type: 'tax', taxAmount: 800 },
  cityTile(31, 'TP.HCM', 'TP.HCM', 'red', 1100),
];

export const MAP_WORLD_TILES: TileDefinition[] = [
  { id: 0, name: 'Xuất Phát', shortName: 'XUẤT PHÁT', type: 'go' },
  cityTile(1, 'Bangkok', 'Bangkok', 'green', 260),
  { id: 2, name: 'Khí Vận', shortName: 'Khí Vận', type: 'community' },
  cityTile(3, 'Bắc Kinh', 'Bắc Kinh', 'green', 280),
  beachTile(4, 'Okinawa', 'Okinawa', 400),
  cityTile(5, 'Taipei', 'Taipei', 'teal', 320),
  cityTile(6, 'New Delhi', 'New Delhi', 'teal', 340),
  cityTile(7, 'Cairo', 'Cairo', 'teal', 360),

  { id: 8, name: 'Hoang Đảo', shortName: 'HOANG ĐẢO', type: 'jail' },
  cityTile(9, 'Bali', 'Bali', 'pink', 420),
  cityTile(10, 'Seoul', 'Seoul', 'pink', 460),
  cityTile(11, 'Sydney', 'Sydney', 'pink', 500),
  { id: 12, name: 'Cơ Hội', shortName: 'Cơ Hội', type: 'chance' },
  cityTile(13, 'Singapore', 'Singapore', 'lightblue', 560),
  beachTile(14, 'Hawaii', 'Hawaii', 500),
  cityTile(15, 'Sao Paulo', 'Sao Paulo', 'lightblue', 600),

  { id: 16, name: 'World Cup', shortName: 'WORLD CUP', type: 'worldcup' },
  cityTile(17, 'Prague', 'Prague', 'magenta', 660),
  beachTile(18, 'Phuket', 'Phuket', 600),
  cityTile(19, 'Berlin', 'Berlin', 'magenta', 700),
  { id: 20, name: 'Cơ Hội', shortName: 'Cơ Hội', type: 'chance' },
  cityTile(21, 'Moscow', 'Moscow', 'purple', 760),
  cityTile(22, 'Geneva', 'Geneva', 'purple', 800),
  cityTile(23, 'Rome', 'Rome', 'purple', 840),

  { id: 24, name: 'Du Lịch', shortName: 'DU LỊCH', type: 'travel' },
  beachTile(25, 'Tahiti', 'Tahiti', 800),
  cityTile(26, 'London', 'London', 'orange', 900),
  cityTile(27, 'Paris', 'Paris', 'orange', 940),
  { id: 28, name: 'Cơ Hội', shortName: 'Cơ Hội', type: 'chance' },
  cityTile(29, 'Tokyo', 'Tokyo', 'red', 1000),
  { id: 30, name: 'Thuế', shortName: 'Thuế', type: 'tax', taxAmount: 800 },
  cityTile(31, 'New York', 'New York', 'red', 1100),
];

export const MAPS: Record<
  MapId,
  { id: MapId; name: string; badge: string; tiles: TileDefinition[] }
> = {
  vn: { id: 'vn', name: 'Việt Nam', badge: 'VN', tiles: MAP_VN_TILES },
  world: { id: 'world', name: 'Thế Giới', badge: 'TG', tiles: MAP_WORLD_TILES },
};

export function shuffleCards<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function createDeck(deck: CardDeckType, mapId: MapId): CardDefinition[] {
  const tiles = MAPS[mapId].tiles;
  const tileName = (id: number) => tiles[id]?.name ?? `Ô ${id}`;

  if (deck === 'chance') {
    return shuffleCards([
      {
        id: 'ch-go',
        deck: 'chance',
        title: 'Về Xuất Phát',
        description: 'Tiến thẳng về Xuất Phát (+2M).',
        effect: { kind: 'moveTo', targetTile: 0, collectGo: true },
      },
      {
        id: 'ch-top',
        deck: 'chance',
        title: 'Siêu Đô Thị',
        description: `Di chuyển tới ${tileName(31)}.`,
        effect: { kind: 'moveTo', targetTile: 31, collectGo: true },
      },
      {
        id: 'ch-worldcup',
        deck: 'chance',
        title: 'Lễ Hội Triển Lãm',
        description: `Tiến thẳng tới ${tileName(16)}!`,
        effect: { kind: 'moveTo', targetTile: 16, collectGo: true },
      },
      {
        id: 'ch-price-boost-1',
        deck: 'chance',
        title: 'Đội Giá',
        description: 'Chọn 1 ô của bạn để ×2 hệ số tiền thuê!',
        effect: { kind: 'priceBoost' },
      },
      {
        id: 'ch-price-boost-2',
        deck: 'chance',
        title: 'Đội Giá Bất Động Sản',
        description: 'Chọn 1 ô của bạn để ×2 hệ số tiền thuê!',
        effect: { kind: 'priceBoost' },
      },
      {
        id: 'ch-travel',
        deck: 'chance',
        title: 'Vé Du Lịch',
        description: `Tiến thẳng tới ${tileName(24)}!`,
        effect: { kind: 'moveTo', targetTile: 24, collectGo: true },
      },
      {
        id: 'ch-beach',
        deck: 'chance',
        title: 'Nghỉ Dưỡng Biển',
        description: 'Tiến tới Bãi Biển gần nhất.',
        effect: { kind: 'nearestBeach' },
      },
      {
        id: 'ch-back-2',
        deck: 'chance',
        title: 'Lùi 2 Ô',
        description: 'Quay lại 2 ô phía sau.',
        effect: { kind: 'moveRelative', steps: -2 },
      },
      {
        id: 'ch-bonus',
        deck: 'chance',
        title: 'Trúng Thưởng',
        description: 'Nhận ngay +1M5.',
        effect: { kind: 'money', amount: 1500 },
      },
      {
        id: 'ch-dividend',
        deck: 'chance',
        title: 'Cổ Tức',
        description: 'Nhận cổ tức +800K.',
        effect: { kind: 'money', amount: 800 },
      },
      {
        id: 'ch-fine',
        deck: 'chance',
        title: 'Phạt Hành Chính',
        description: 'Nộp phạt -500K.',
        effect: { kind: 'money', amount: -500 },
      },
      {
        id: 'ch-repairs',
        deck: 'chance',
        title: 'Bảo Trì',
        description: '300K/Nhà và 600K/Kỳ Quan.',
        effect: { kind: 'repairs', perHouse: 300, perLandmark: 600 },
      },
      {
        id: 'ch-party',
        deck: 'chance',
        title: 'Tiệc Chủ Tịch',
        description: 'Trả mỗi người khác 300K.',
        effect: { kind: 'payToAll', amount: 300 },
      },
      {
        id: 'ch-island',
        deck: 'chance',
        title: 'Lạc Hoang Đảo',
        description: 'Ra thẳng Hoang Đảo!',
        effect: { kind: 'jail' },
      },
      {
        id: 'ch-escape',
        deck: 'chance',
        title: 'Thẻ Thoát Đảo',
        description: 'Giữ thẻ để thoát Hoang Đảo miễn phí.',
        effect: { kind: 'jailFree' },
      },
    ]);
  }

  return shuffleCards([
    {
      id: 'cc-go',
      deck: 'community',
      title: 'Khởi Hành Mới',
      description: 'Về Xuất Phát nhận +2M.',
      effect: { kind: 'moveTo', targetTile: 0, collectGo: true },
    },
    {
      id: 'cc-bank',
      deck: 'community',
      title: 'Ngân Hàng Thưởng',
      description: 'Nhận ngay +1M5.',
      effect: { kind: 'money', amount: 1500 },
    },
    {
      id: 'cc-stock',
      deck: 'community',
      title: 'Chốt Lời',
      description: 'Nhận +900K.',
      effect: { kind: 'money', amount: 900 },
    },
    {
      id: 'cc-birthday',
      deck: 'community',
      title: 'Mừng Sinh Nhật',
      description: 'Mỗi người chơi tặng bạn 300K.',
      effect: { kind: 'collectFromAll', amount: 300 },
    },
    {
      id: 'cc-tax-refund',
      deck: 'community',
      title: 'Hoàn Thuế',
      description: 'Nhận +600K.',
      effect: { kind: 'money', amount: 600 },
    },
    {
      id: 'cc-hospital',
      deck: 'community',
      title: 'Viện Phí',
      description: 'Thanh toán -700K.',
      effect: { kind: 'money', amount: -700 },
    },
    {
      id: 'cc-tuition',
      deck: 'community',
      title: 'Phí Quản Lý',
      description: 'Nộp -400K.',
      effect: { kind: 'money', amount: -400 },
    },
    {
      id: 'cc-repairs',
      deck: 'community',
      title: 'Chỉnh Trang Đô Thị',
      description: '300K/Nhà và 700K/Kỳ Quan.',
      effect: { kind: 'repairs', perHouse: 300, perLandmark: 700 },
    },
    {
      id: 'cc-escape',
      deck: 'community',
      title: 'Thẻ Thoát Đảo',
      description: 'Thoát Hoang Đảo miễn phí.',
      effect: { kind: 'jailFree' },
    },
    {
      id: 'cc-island',
      deck: 'community',
      title: 'Bão Biển',
      description: 'Dạt vào Hoang Đảo!',
      effect: { kind: 'jail' },
    },
  ]);
}
