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
      <div className="my-6 rounded-none border-x-0 border-y border-[var(--mr-border)] bg-[var(--mr-bg)] px-4 py-8 text-center sm:my-8 sm:rounded-[13px] sm:border sm:px-6 sm:py-10">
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
