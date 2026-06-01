import type { ChunkingConfig, TextChunk } from '@/types/rag';

export function chunkText(
  text: string,
  config: Pick<ChunkingConfig, 'chunkSize' | 'chunkOverlap' | 'maxChunks'>
): TextChunk[] {
  const normalized = text.replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];

  const { chunkSize, chunkOverlap, maxChunks } = config;
  const step = Math.max(1, chunkSize - chunkOverlap);
  const chunks: TextChunk[] = [];

  for (let start = 0; start < normalized.length && chunks.length < maxChunks; start += step) {
    const end = Math.min(start + chunkSize, normalized.length);
    const slice = normalized.slice(start, end).trim();
    if (!slice) continue;

    chunks.push({
      id: `chunk-${chunks.length + 1}`,
      index: chunks.length,
      text: slice,
      charCount: slice.length,
    });

    if (end >= normalized.length) break;
  }

  return chunks;
}
