'use client';

import * as React from 'react';
import Image from 'next/image';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export interface CarouselSlide {
  src: string;
  alt: string;
  label: string;
}

export function HeroCarouselBackground({
  slides,
  activeIdx,
  onSelect,
}: {
  slides: CarouselSlide[];
  activeIdx: number;
  onSelect: (idx: number) => void;
}) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[24px] sm:rounded-[28px]">
      {slides.map((slide, idx) => {
        const active = idx === activeIdx;
        return (
          <div
            key={slide.src}
            aria-hidden={!active}
            className={`absolute inset-0 transition-all duration-1000 ease-out motion-reduce:transition-none ${
              active ? 'scale-100 opacity-100' : 'scale-105 opacity-0'
            }`}
          >
            <Image
              src={slide.src}
              alt={slide.alt}
              fill
              priority={idx === 0}
              sizes="(max-width: 768px) 100vw, 1200px"
              className="object-cover object-center"
            />
          </div>
        );
      })}

      {/* Deep Emerald Scrim ensuring WCAG AA/AAA text contrast over any photo */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(120deg, rgba(3, 46, 34, 0.93) 0%, rgba(6, 78, 59, 0.86) 52%, rgba(11, 107, 79, 0.72) 100%)',
        }}
      />
    </div>
  );
}

export function HeroCarouselControls({
  slides,
  activeIdx,
  onPrev,
  onNext,
  onSelect,
}: {
  slides: CarouselSlide[];
  activeIdx: number;
  onPrev: () => void;
  onNext: () => void;
  onSelect: (idx: number) => void;
}) {
  const current = slides[activeIdx];
  return (
    <div className="relative z-10 mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-white/15 pt-3.5 text-xs text-emerald-100">
      <div className="flex items-center gap-2">
        <span className="inline-block h-2 w-2 rounded-full bg-emerald-400" />
        <span className="font-semibold text-white/95">{current?.label}</span>
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onPrev}
          aria-label="Foto UMKM sebelumnya"
          className="flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-black/25 text-white hover:bg-white/20"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-1 px-1">
          {slides.map((s, idx) => (
            <button
              key={s.src}
              type="button"
              onClick={() => onSelect(idx)}
              aria-label={`Pilih slide ${idx + 1}: ${s.label}`}
              className={`h-2 rounded-full transition-all ${
                idx === activeIdx ? 'w-5 bg-emerald-400' : 'w-2 bg-white/40 hover:bg-white/70'
              }`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={onNext}
          aria-label="Foto UMKM berikutnya"
          className="flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-black/25 text-white hover:bg-white/20"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
