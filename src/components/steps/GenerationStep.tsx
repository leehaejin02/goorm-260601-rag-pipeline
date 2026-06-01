import ReactMarkdown from 'react-markdown';
import type { RetrievalResult } from '@/types/rag';
import { truncate } from '@/lib/utils';

interface GenerationStepProps {
  answer: string | null;
  source: 'openrouter' | 'mock' | null;
  contexts: RetrievalResult[];
}

export function GenerationStep({ answer, source, contexts }: GenerationStepProps) {
  if (!answer) {
    return (
      <p className="text-sm text-muted-foreground">
        5단계에서 검색된 컨텍스트를 GPT에 전달하여 최종 답변이 생성됩니다.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-xs">
        <span
          className={
            source === 'openrouter'
              ? 'rounded-full bg-green-100 text-green-800 px-2 py-0.5'
              : 'rounded-full bg-amber-100 text-amber-800 px-2 py-0.5'
          }
        >
          {source === 'openrouter' ? 'OpenRouter GPT' : '데모/mock'}
        </span>
        <span className="text-muted-foreground">5단계 컨텍스트 {contexts.length}개 기반</span>
      </div>
      <article className="prose prose-sm max-w-none rounded-md bg-muted/20 p-4">
        <ReactMarkdown>{answer}</ReactMarkdown>
      </article>
      {contexts.length > 0 && (
        <div>
          <p className="text-xs font-medium text-muted-foreground mb-2">인용 출처 청크</p>
          <ul className="space-y-1 text-xs text-muted-foreground">
            {contexts.map((c) => (
              <li key={c.chunkId}>
                청크 {c.chunkIndex + 1} (유사도 {(c.score * 100).toFixed(1)}%):{' '}
                {truncate(c.text, 100)}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
