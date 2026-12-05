'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

export function RevealOnScroll({
  children,
  className,
  delayMs = 0,
  variant = 'fade-up',
}: {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
  variant?: 'fade-up' | 'fade-in' | 'scale-up';
}) {
  const ref = React.useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = React.useState(false);

  React.useEffect(() => {
    const node = ref.current;
    if (!node) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const hiddenClass =
    variant === 'scale-up'
      ? 'opacity-0 scale-[0.97]'
      : variant === 'fade-in'
        ? 'opacity-0'
        : 'opacity-0 translate-y-5';

  return (
    <div
      ref={ref}
      style={{ transitionDelay: visible ? `${delayMs}ms` : '0ms' }}
      className={cn(
        'transition-all duration-500 ease-out will-change-transform motion-reduce:transform-none motion-reduce:opacity-100',
        visible ? 'translate-y-0 scale-100 opacity-100' : hiddenClass,
        className
      )}
    >
      {children}
    </div>
  );
}
