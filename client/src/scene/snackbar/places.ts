/** Gazak bari - zaldan alohida joyda qurilgan xona; chap eshik orqali o'tiladi. */
export const BAR = { x: -30, z: -9.2, w: 10, d: 8, h: 3.6 };
/** Shu X dan chapda turgan har kim barda hisoblanadi */
export const BAR_MAX_X = -18;
export const HALL_DOOR = { x: -8.88, y: 1.2, z: -9.2 };
export const TO_BAR = { pos: [-26.6, 0, -9.2] as const, yaw: Math.PI / 2 };
export const TO_HALL = { pos: [-7.7, 0, -9.2] as const, yaw: -Math.PI / 2 };

export type SnackId = 'popcorn' | 'cola' | 'nachos';
export const SNACKS: { id: SnackId; label: string; icon: string; bites: number }[] = [
  { id: 'popcorn', label: 'Popkorn', icon: '🍿', bites: 6 },
  { id: 'cola', label: 'Kola', icon: '🥤', bites: 5 },
  { id: 'nachos', label: 'Nachos', icon: '🌮', bites: 4 },
];
