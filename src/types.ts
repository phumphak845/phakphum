export interface KeyBindings {
  moveLeft: string;
  moveRight: string;
  jump: string;
  dash: string;
}

export type GameView = 'MENU' | 'GAME' | 'OPTIONS' | 'HOW_TO_PLAY' | 'LEADERBOARD';

export interface Obstacle {
  x: number;
  y: number;
  width: number;
  height: number;
  type: 'stump' | 'ghost' | 'rock' | 'fire';
  speed: number;
  passed: boolean;
  frame: number;
}

export interface Collectible {
  x: number;
  y: number;
  size: number;
  type: 'mask' | 'bell' | 'rice';
  points: number;
  collected: boolean;
  pulseOffset: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
}

export interface GameStats {
  score: number;
  distance: number;
  collectedMasks: number;
  collectedBells: number;
  collectedRice: number;
  highScore: number;
}
