import Image from 'next/image';
import { cn } from '@/lib/utils';

/**
 * High-contrast brand mark & website title using the official UMKM Grow AI logo.
 * Frames the dark-green-on-white logo inside a crisp white badge so it stands out
 * across light mode, dark mode, and deep-emerald surfaces.
 */
export function BrandLogo({
  size = 'md',
  subtitle = 'Penasihat Bisnis Kuliner',
  showTitle = true,
  className,
}: {
  size?: 'sm' | 'md' | 'lg';
  subtitle?: string;
  showTitle?: boolean;
  className?: string;
}) {
  const imgBoxClass =
    size === 'lg'
      ? 'h-12 w-12 rounded-2xl p-1'
      : size === 'sm'
        ? 'h-9 w-9 rounded-xl p-0.5'
        : 'h-10 w-10 rounded-xl p-0.5 sm:h-11 sm:w-11 sm:rounded-2xl';

  return (
    <div className={cn('inline-flex min-w-0 items-center gap-2.5', className)}>
      <div
        className={cn(
          'relative shrink-0 overflow-hidden border border-emerald-800/20 bg-white shadow-sm ring-1 ring-black/5',
          imgBoxClass
        )}
      >
        <Image
          src="/images/brand/umkm-grow-ai-logo.jpg"
          alt="Logo UMKM Grow AI"
          fill
          priority
          sizes="48px"
          className="object-contain p-0.5"
        />
      </div>

      {showTitle && (
        <div className="min-w-0">
          <p
            className={cn(
              'truncate font-extrabold tracking-tight text-[#042F24] dark:text-white',
              size === 'lg' ? 'text-lg sm:text-xl' : 'text-sm sm:text-base'
            )}
          >
            UMKM Grow AI
          </p>
          {subtitle && (
            <p className="truncate text-[10px] font-semibold text-slate-600 dark:text-emerald-200/80 sm:text-[11px]">
              {subtitle}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
