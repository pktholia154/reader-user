import React from 'react';
import type { MicroBlock } from '@/lib/contract/types';
import {
  normalizeBlock,
  promoteCheckpointActivitiesToMcqs,
  type NormalizedMicroBlock,
} from '@/lib/reader/normalizeChapter';
import { LiveMicroBlockClient } from './LiveMicroBlockClient';

export function MicroBlockRenderer({
  blocks,
  normalizedBlocks,
  chapterKey,
}: {
  blocks?: MicroBlock[];
  normalizedBlocks?: NormalizedMicroBlock[];
  chapterKey?: string;
}) {
  const resolved: NormalizedMicroBlock[] =
    normalizedBlocks && normalizedBlocks.length > 0
      ? normalizedBlocks
      : (() => {
          if (!blocks || blocks.length === 0) return [];
          const counter = { count: 0 };
          const initial = blocks.map((b, idx) =>
            normalizeBlock(b, idx, chapterKey || 'live', counter)
          );
          return promoteCheckpointActivitiesToMcqs(initial, counter);
        })();

  if (resolved.length === 0) {
    return (
      <div className="my-8 rounded-[13px] border border-[var(--mr-border)] bg-[var(--mr-surface)] px-6 py-10 text-center">
        <p className="font-display text-[var(--mr-text-base)] font-semibold text-[var(--mr-fg)]">
          Chapter content is not available yet
        </p>
        <p className="mt-1 text-[var(--mr-text-xs)] text-[var(--mr-muted)]">
          Once the chapter blob is uploaded to Firebase Storage, its sections will appear here.
        </p>
      </div>
    );
  }

  return <LiveMicroBlockClient blocks={resolved} chapterKey={chapterKey} />;
}
