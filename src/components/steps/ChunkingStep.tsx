import type { TextChunk } from '@/types/rag';
import { truncate } from '@/lib/utils';

interface ChunkingStepProps {
  chunks: TextChunk[];
  sourceCharCount?: number;
}

export function ChunkingStep({ chunks, sourceCharCount }: ChunkingStepProps) {
  if (chunks.length === 0) {
    return <p className="text-sm text-muted-foreground">청킹 실행 후 조각 목록이 표시됩니다.</p>;
  }

  return (
    <div className="space-y-3">
      {sourceCharCount != null && (
        <p className="text-xs text-muted-foreground">
          1단계에서 {sourceCharCount.toLocaleString()}자 추출 → {chunks.length}개 청크 생성
        </p>
      )}
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 max-h-64 overflow-auto">
        {chunks.map((chunk) => (
          <div key={chunk.id} className="rounded-md border bg-muted/20 p-3">
            <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
              <span className="font-mono">{chunk.id}</span>
              <span>{chunk.charCount}자</span>
            </div>
            <p className="text-xs leading-relaxed">{truncate(chunk.text, 160)}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
