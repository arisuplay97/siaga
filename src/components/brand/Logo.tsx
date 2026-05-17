import { cn } from '@/lib/utils';

export function Logo({
  size = 36,
  showText = true,
  variant = 'color',
  className,
}: {
  size?: number;
  showText?: boolean;
  variant?: 'color' | 'mono' | 'white';
  className?: string;
}) {
  const stroke =
    variant === 'white' ? '#ffffff' : variant === 'mono' ? 'currentColor' : 'hsl(var(--primary))';
  const accent =
    variant === 'white' ? '#ffffff' : variant === 'mono' ? 'currentColor' : 'hsl(var(--accent))';
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="Logo SIAGA TIARA"
        role="img"
      >
        <defs>
          <linearGradient id="siaga-grad" x1="0" x2="48" y1="0" y2="48" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor={stroke} />
            <stop offset="1" stopColor={accent} />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="44" height="44" rx="12" fill="url(#siaga-grad)" opacity="0.12" />
        <path
          d="M24 8c5 6 10 11 10 17a10 10 0 1 1-20 0c0-6 5-11 10-17z"
          fill="url(#siaga-grad)"
          opacity="0.95"
        />
        <path
          d="M19 26c1.5 1.5 3 2 5 2s3.5-.5 5-2"
          stroke="#fff"
          strokeWidth="1.6"
          strokeLinecap="round"
          fill="none"
        />
      </svg>
      {showText && (
        <div className="leading-tight">
          <p className="font-display text-sm font-bold tracking-tight">SIAGA TIARA</p>
          <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
            Tirta Ardhia Rinjani
          </p>
        </div>
      )}
    </div>
  );
}
