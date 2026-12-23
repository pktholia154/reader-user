'use client';

import React from 'react';
import type { NormalizedMicroBlock } from '@/lib/reader/normalizeChapter';
import { usePersistedAttempts } from '@/lib/reader/usePersistedAttempts';
import { useReader } from '@/components/providers/ReaderProvider';
import { MicroBlockRendererV2 } from './MicroBlockRendererV2';

export function LiveMicroBlockClient({
  blocks,
  chapterKey = 'live-chapter',
}: {
  blocks: NormalizedMicroBlock[];
  chapterKey?: string;
}) {
  const { theme } = useReader();
  const { attempts, selectOption, retryQuestion } = usePersistedAttempts(
    `mr:mcq_attempts:${chapterKey}`
  );

  return (
    <MicroBlockRendererV2
      blocks={blocks}
      theme={theme}
      mcqAnswers={attempts}
      onMcqSelect={selectOption}
      onMcqRetry={retryQuestion}
    />
  );
}
