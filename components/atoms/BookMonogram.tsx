import React from 'react';
import {
  Atom,
  BookOpen,
  Code2,
  Cpu,
  Dna,
  Flame,
  FlaskConical,
  Globe,
  Grid3x3,
  Landmark,
  Network,
  Orbit,
  Server,
  Sigma,
  Waves,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export interface BookMonogramProps {
  slug: string;
  title: string;
  categorySlug?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'fill';
  className?: string;
}

const CATEGORY_PALETTE_INDEX: Record<string, number> = {
  mathematics: 0,
  chemistry: 1,
  physics: 7,
  'computer-science': 5,
  biology: 6,
  science: 1,
  economics: 3,
  history: 4,
};

function computePaletteIndex(slug: string, categorySlug?: string): number {
  let hash = 0;
  for (let i = 0; i < slug.length; i += 1) {
    hash = (hash * 31 + slug.charCodeAt(i)) >>> 0;
  }
  const offset =
    categorySlug && categorySlug in CATEGORY_PALETTE_INDEX
      ? CATEGORY_PALETTE_INDEX[categorySlug]
      : 0;
  return (hash + offset) % 8;
}

function pickTitleIcon(text: string, iconProps: {
  className: string;
  strokeWidth: number;
  'aria-hidden': true;
}): React.ReactNode | null {
  // Specific title-driven concepts first (English, Hindi, Arabic)
  if (/thermo|entropy|enthalpy|heat|ensemble/.test(text)) {
    return <Flame {...iconProps} />;
  }
  if (/compiler|parser|syntax|code|programming|software/.test(text)) {
    return <Code2 {...iconProps} />;
  }
  if (/distributed|consensus|raft|cluster|replication|networked/.test(text)) {
    return <Server {...iconProps} />;
  }
  if (/graph|tree|path|network|routing/.test(text)) {
    return <Network {...iconProps} />;
  }
  if (/optics|basariyat|بصريات|mawjat|موج|wave|harmonic|oscillat|acoust/.test(text)) {
    return <Waves {...iconProps} />;
  }
  if (/linear\s*algebra|matrix|matrices|vector|spectral|eigen|geometric|geometry/.test(text)) {
    return <Grid3x3 {...iconProps} />;
  }
  if (/calculus|kalan|कलन|अवकलन|समाकलन|analysis|metric|integral|differential|measure/.test(text)) {
    return <Sigma {...iconProps} />;
  }
  if (/bioenerg|enzyme|protein|dna|gene|genet|cell|metabolism|hemoglobin/.test(text)) {
    return <Dna {...iconProps} />;
  }
  if (/chemical|chemistry|kinetics|orbital|catalys|reaction|organic|molecule|molecular/.test(text)) {
    return <FlaskConical {...iconProps} />;
  }
  if (/quantum|atomic|atom|nuclear|particle/.test(text)) {
    return <Atom {...iconProps} />;
  }
  if (/mechanic|dynamics|newton|lagrang|hamilton|orbit|kinemat/.test(text)) {
    return <Orbit {...iconProps} />;
  }
  if (/algorithm|complexity|computer|system|hardware|cpu/.test(text)) {
    return <Cpu {...iconProps} />;
  }
  if (/econ|financ|hist|law|politic|civil/.test(text)) {
    return <Landmark {...iconProps} />;
  }
  if (/geo|earth|climate|planet|atlas/.test(text)) {
    return <Globe {...iconProps} />;
  }
  return null;
}

function renderSubjectIcon(
  title: string,
  categorySlug?: string,
  slug?: string
): React.ReactNode {
  const iconProps = {
    className: 'mr-monogram-icon text-white/90',
    strokeWidth: 2,
    'aria-hidden': true as const,
  };

  // Match strictly from title first, then slug, then category fallback
  const fromTitle = pickTitleIcon(title.toLowerCase(), iconProps);
  if (fromTitle) return fromTitle;

  const fromSlug = slug ? pickTitleIcon(slug.toLowerCase(), iconProps) : null;
  if (fromSlug) return fromSlug;

  const cat = (categorySlug || '').toLowerCase();
  if (cat.includes('math')) return <Sigma {...iconProps} />;
  if (cat.includes('chem')) return <FlaskConical {...iconProps} />;
  if (cat.includes('phys')) return <Atom {...iconProps} />;
  if (cat.includes('comp')) return <Cpu {...iconProps} />;
  if (cat.includes('bio')) return <Dna {...iconProps} />;
  if (cat.includes('econ') || cat.includes('hist')) return <Landmark {...iconProps} />;
  if (cat.includes('geo')) return <Globe {...iconProps} />;
  return <BookOpen {...iconProps} />;
}

export function extractMonogramLetters(title: string): string {
  const cleaned = title.replace(/[^\p{L}\p{N}\s]/gu, ' ').trim();
  if (!cleaned) return 'MR';
  const chars = Array.from(cleaned.replace(/\s+/g, ''));
  return chars.slice(0, 2).join('').toUpperCase();
}

const SIZE_CLASSES: Record<NonNullable<BookMonogramProps['size']>, string> = {
  xs: 'h-11 w-11',
  sm: 'h-14 w-14',
  md: 'h-[4.75rem] w-[4.75rem] sm:h-[5.25rem] sm:w-[5.25rem]',
  lg: 'h-24 w-24',
  xl: 'h-36 w-36 sm:h-44 sm:w-44',
  fill: 'w-full',
};

/**
 * Pure CSS & color-based 1:1 squircle thumbnail inspired by clean native app icons:
 * subtle 3x3 translucent grid, soft top-end orb highlight, large bold 2-letter monogram,
 * and minimal outline discipline icon underneath.
 */
export function BookMonogram({
  slug,
  title,
  categorySlug,
  size = 'fill',
  className,
}: BookMonogramProps) {
  const paletteIdx = computePaletteIndex(slug, categorySlug);
  const letters = extractMonogramLetters(title);
  const showIcon = size !== 'xs';

  return (
    <div
      aria-hidden="true"
      className={cn(
        'mr-monogram-tile relative aspect-square shrink-0 select-none overflow-hidden flex flex-col items-center justify-center',
        size === 'fill' && 'mr-monogram-fill',
        size === 'md' && 'mr-monogram-md',
        `mr-monogram-${paletteIdx}`,
        SIZE_CLASSES[size],
        className
      )}
    >
      {/* Subtle 3x3 translucent grid overlay */}
      <span className="mr-monogram-grid pointer-events-none absolute inset-0" />

      {/* Top-end soft circular highlight orb */}
      <span className="pointer-events-none absolute -top-[14%] -end-[14%] h-[54%] w-[54%] rounded-full bg-white/14" />

      {/* Centered large bold monogram + minimal outline subject icon */}
      <div className="relative z-10 flex flex-col items-center justify-center gap-[8%]">
        <span
          className={cn(
            'font-display font-extrabold text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.14)]',
            showIcon ? 'mr-monogram-letters' : 'mr-monogram-letters-solo'
          )}
        >
          {letters}
        </span>
        {showIcon && renderSubjectIcon(title, categorySlug, slug)}
      </div>
    </div>
  );
}
