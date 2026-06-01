import type { TextChunk } from '@/types/rag';
import { formatVectorPreview } from '@/lib/utils';

interface EmbeddingStepProps {
  chunks: TextChunk[];
  progress: number;
  dimensions: number;
  sampleVector?: number[] | null;
}

export function EmbeddingStep({ chunks, progress, dimensions, sampleVector }: EmbeddingStepProps) {
  if (chunks.length === 0) {
    return <p className="text-sm text-muted-foreground">임베딩 실행 후 벡터 정보가 표시됩니다.</p>;
  }

  return (
    <div className="space-y-4">
      <p className="text-xs text-muted-foreground">
        2단계 {chunks.length}개 청크 → OpenRouter 임베딩 API 호출
      </p>
      <div>
        <div className="flex justify-between text-xs mb-1">
          <span>진행률</span>
          <span>{progress}%</span>
        </div>
        <div className="h-2 rounded-full bg-muted overflow-hidden">
          <div
            className="h-full bg-primary transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
      <div className="grid gap-2 sm:grid-cols-2 text-sm">
        <div className="rounded-md bg-muted/50 p-3">
          <p className="text-xs text-muted-foreground">벡터 차원</p>
          <p className="font-mono font-medium">{dimensions || '—'}</p>
        </div>
        <div className="rounded-md bg-muted/50 p-3">
          <p className="text-xs text-muted-foreground">변환된 청크 수</p>
          <p className="font-medium">{progress >= 100 ? chunks.length : '처리 중…'}</p>
        </div>
      </div>
      {sampleVector && sampleVector.length > 0 && (
        <div>
          <p className="text-xs text-muted-foreground mb-1">첫 번째 청크 벡터 샘플</p>
          <code className="block rounded-md bg-muted/30 p-2 text-xs font-mono break-all">
            {formatVectorPreview(sampleVector, 8)}
          </code>
        </div>
      )}
    </div>
  );
}
