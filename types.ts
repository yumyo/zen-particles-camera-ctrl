export enum ShapeType {
  SPHERE = 'Sphere',
  HEART = 'Heart',
  FLOWER = 'Flower',
  SATURN = 'Saturn',
  BUDDHA = 'Meditate', // Abstract geometric representation
  FIREWORKS = 'Fireworks'
}

export interface ParticleConfig {
  shape: ShapeType;
  color: string;
  count: number;
}

export interface VisionState {
  isConnected: boolean;
  isStreaming: boolean;
  tension: number; // 0.0 to 1.0
  error?: string;
}
