/**
 * Tiny 8-point SVG sparkline derived from the 24h price change.
 * No extra API calls needed — purely visual trend indicator.
 */
interface Props {
  change: number; // priceChange24h percent
  width?: number;
  height?: number;
}

export default function TokenSparkline({ change, width = 64, height = 24 }: Props) {
  const points = 8;
  const up = change >= 0;
  const color = up ? '#34d399' : '#f87171';

  // Generate a plausible path that trends in the direction of `change`
  const seed = Math.abs(change * 137.5) % 100;
  const raw: number[] = [];
  let v = 50;
  for (let i = 0; i < points; i++) {
    const noise = ((seed * (i + 1) * 1.61803) % 20) - 10;
    const trend = (change / points) * 1.5;
    v = Math.max(5, Math.min(95, v + trend + noise * 0.4));
    raw.push(v);
  }

  // Normalize to [4, height-4]
  const min = Math.min(...raw);
  const max = Math.max(...raw);
  const range = max - min || 1;
  const norm = raw.map((y) => height - 4 - ((y - min) / range) * (height - 8));

  const step = (width - 4) / (points - 1);
  const d = norm
    .map((y, i) => `${i === 0 ? 'M' : 'L'}${2 + i * step},${y.toFixed(1)}`)
    .join(' ');

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} fill="none">
      <path d={d} stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
