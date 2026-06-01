import type { SampleDocument } from '@/types/rag';
import { truncate } from '@/lib/utils';

interface DocumentCollectStepProps {
  document: SampleDocument | null;
}

export function DocumentCollectStep({ document }: DocumentCollectStepProps) {
  if (!document) {
    return <p className="text-sm text-muted-foreground">샘플 문서를 선택하면 이 단계에서 내용을 확인할 수 있습니다.</p>;
  }

  return (
    <div className="space-y-3">
      <div className="grid gap-2 sm:grid-cols-3 text-sm">
        <div className="rounded-md bg-muted/50 p-3">
          <p className="text-xs text-muted-foreground">제목</p>
          <p className="font-medium">{document.title}</p>
        </div>
        <div className="rounded-md bg-muted/50 p-3">
          <p className="text-xs text-muted-foreground">파일</p>
          <p className="font-medium">{document.fileName}</p>
        </div>
        <div className="rounded-md bg-muted/50 p-3">
          <p className="text-xs text-muted-foreground">글자 수</p>
          <p className="font-medium">{document.charCount.toLocaleString()}자</p>
        </div>
      </div>
      <div>
        <p className="text-xs text-muted-foreground mb-1">본문 미리보기 (처음 800자)</p>
        <pre className="max-h-48 overflow-auto rounded-md bg-muted/30 p-3 text-xs whitespace-pre-wrap leading-relaxed">
          {truncate(document.text, 800)}
        </pre>
      </div>
    </div>
  );
}
