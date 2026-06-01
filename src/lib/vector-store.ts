import type { RetrievalResult, VectorRecord } from '@/types/rag';

export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length === 0) return 0;

  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }

  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}

export function searchVectors(
  queryEmbedding: number[],
  records: VectorRecord[],
  topK: number
): RetrievalResult[] {
  return records
    .map((record) => ({
      chunkId: record.chunkId,
      chunkIndex: record.chunkIndex,
      text: record.text,
      score: cosineSimilarity(queryEmbedding, record.embedding),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}

export function createMockEmbedding(text: string, dimensions = 64): number[] {
  const vector = new Array(dimensions).fill(0);
  for (let i = 0; i < text.length; i++) {
    const idx = i % dimensions;
    vector[idx] += text.charCodeAt(i) / 1000;
  }
  const norm = Math.sqrt(vector.reduce((sum, v) => sum + v * v, 0)) || 1;
  return vector.map((v) => v / norm);
}
