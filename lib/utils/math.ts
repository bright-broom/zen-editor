export const clamp = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), max);

export const wrapIndex = (index: number, length: number): number =>
  length <= 0 ? 0 : ((index % length) + length) % length;
