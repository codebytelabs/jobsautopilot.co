export type BrandDirection = 'flight_delta' | 'parallel_loops' | 'archival_seal';

export interface MarkLayer {
  readonly id: string;
  readonly d: string;
  readonly role: 'cobalt' | 'emerald';
  readonly fillRule?: 'evenodd' | 'nonzero';
}

export const BRAND_MARK_GEOMETRY: Record<
  BrandDirection,
  { primary: readonly MarkLayer[]; small: readonly MarkLayer[] }
> = {
  flight_delta: {
    primary: [
      { id: 'flight-wing', d: 'M14 52 L86 14 L66 86 L48 86 L60 42 L14 68 Z', role: 'cobalt' },
      { id: 'truth-datum', d: 'M14 76 L38 64 L38 86 L14 86 Z', role: 'emerald' },
    ],
    small: [
      { id: 'flight-wing-sm', d: 'M12 50 L88 12 L68 88 L48 88 L60 42 L12 66 Z', role: 'cobalt' },
      { id: 'truth-datum-sm', d: 'M12 76 L34 66 L34 88 L12 88 Z', role: 'emerald' },
    ],
  },
  parallel_loops: {
    primary: [
      { id: 'loop-north', d: 'M22 46 L52 16 L86 16 L86 32 L58 32 L38 52 L22 52 Z', role: 'cobalt' },
      { id: 'loop-south', d: 'M14 84 L14 68 L42 68 L62 48 L78 48 L78 54 L48 84 Z', role: 'emerald' },
    ],
    small: [
      { id: 'loop-north-sm', d: 'M22 46 L52 16 L86 16 L86 32 L58 32 L38 52 L22 52 Z', role: 'cobalt' },
      { id: 'loop-south-sm', d: 'M14 84 L14 68 L42 68 L62 48 L78 48 L78 54 L48 84 Z', role: 'emerald' },
    ],
  },
  archival_seal: {
    primary: [
      {
        id: 'sheet-frame',
        d: 'M18 14 L62 14 L82 34 L82 86 L18 86 Z M32 28 L32 72 L68 72 L68 40 L56 28 Z',
        role: 'cobalt',
        fillRule: 'evenodd',
      },
      { id: 'fact-seal', d: 'M42 44 L58 44 L58 60 L42 60 Z', role: 'emerald' },
    ],
    small: [
      {
        id: 'sheet-frame-sm',
        d: 'M18 14 L62 14 L82 34 L82 86 L18 86 Z M32 28 L32 72 L68 72 L68 40 L56 28 Z',
        role: 'cobalt',
        fillRule: 'evenodd',
      },
      { id: 'fact-seal-sm', d: 'M42 44 L58 44 L58 60 L42 60 Z', role: 'emerald' },
    ],
  },
};
