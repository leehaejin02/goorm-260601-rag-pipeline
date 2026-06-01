import type { RetrievalResult } from '@/types/rag';
import { truncate } from '@/lib/utils';

interface RetrievalStepProps {
  query: string;
  results: RetrievalResult[];
  hasQueryEmbedding: boolean;
}

export function RetrievalStep({ query, results, hasQueryEmbedding }: RetrievalStepProps) {
  if (results.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        질문 임베딩 후 4단계 Vector DB에서 코사인 유사도 Top-K 검색 결과가 표시됩니다.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-xs text-muted-foreground">
        4단계 DB 검색 · 질문: &quot;{truncate(query, 80)}&quot;
        {hasQueryEmbedding && ' · 질문 벡터 생성 완료'}
      </p>
      <div className="space-y-2">
        {results.map((r, i) => (
          <div key={r.chunkId} className="rounded-md border p-3">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs font-medium">
                #{i + 1} · 청크 {r.chunkIndex + 1}
              </span>
              <span className="text-xs font-mono text-primary">
                {(r.score * 100).toFixed(1)}%
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-muted mb-2 overflow-hidden">
              <div
                className="h-full bg-primary rounded-full"
                style={{ width: `${Math.min(100, r.score * 100)}%` }}
              />
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">{truncate(r.text, 200)}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
