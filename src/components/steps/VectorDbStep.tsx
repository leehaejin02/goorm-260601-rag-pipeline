import type { VectorRecord } from '@/types/rag';
import { truncate } from '@/lib/utils';

interface VectorDbStepProps {
  vectors: VectorRecord[];
}

export function VectorDbStep({ vectors }: VectorDbStepProps) {
  if (vectors.length === 0) {
    return <p className="text-sm text-muted-foreground">벡터 DB 적재 후 저장 레코드가 표시됩니다.</p>;
  }

  return (
    <div className="space-y-3">
      <p className="text-xs text-muted-foreground">
        3단계 벡터 {vectors.length}개 → 인메모리 Vector DB 적재 완료
      </p>
      <div className="overflow-auto max-h-56 rounded-md border">
        <table className="w-full text-xs">
          <thead className="bg-muted/50 sticky top-0">
            <tr>
              <th className="px-3 py-2 text-left font-medium">ID</th>
              <th className="px-3 py-2 text-left font-medium">청크</th>
              <th className="px-3 py-2 text-left font-medium">차원</th>
              <th className="px-3 py-2 text-left font-medium">미리보기</th>
            </tr>
          </thead>
          <tbody>
            {vectors.map((v) => (
              <tr key={v.id} className="border-t">
                <td className="px-3 py-2 font-mono">{v.id}</td>
                <td className="px-3 py-2">#{v.chunkIndex + 1}</td>
                <td className="px-3 py-2">{v.embedding.length}</td>
                <td className="px-3 py-2 text-muted-foreground">{truncate(v.text, 60)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
