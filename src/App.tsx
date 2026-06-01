import { useCallback, useMemo, useState } from 'react';
import { Loader2, Play, SkipForward, RotateCcw } from 'lucide-react';
import { PipelineFlow } from '@/components/PipelineFlow';
import { SampleSelector } from '@/components/SampleSelector';
import { StepPanel } from '@/components/StepPanel';
import { DocumentCollectStep } from '@/components/steps/DocumentCollectStep';
import { ChunkingStep } from '@/components/steps/ChunkingStep';
import { EmbeddingStep } from '@/components/steps/EmbeddingStep';
import { VectorDbStep } from '@/components/steps/VectorDbStep';
import { RetrievalStep } from '@/components/steps/RetrievalStep';
import { GenerationStep } from '@/components/steps/GenerationStep';
import { useRagPipeline } from '@/hooks/useRagPipeline';
import { PIPELINE_STEPS, type PipelineStep } from '@/types/rag';
import { cn } from '@/lib/utils';

function completedThroughStep(step: PipelineStep): PipelineStep | null {
  if (step === 'idle' || step === 'error') return null;
  if (step === 'done') return 'generate';
  return step;
}

export default function App() {
  const pipeline = useRagPipeline();
  const [running, setRunning] = useState(false);
  const [selectedSampleId, setSelectedSampleId] = useState<string | null>(null);

  const completedThrough = useMemo(
    () => completedThroughStep(pipeline.step),
    [pipeline.step]
  );

  const isStepCompleted = useCallback(
    (stepId: PipelineStep) => {
      if (!completedThrough) return false;
      const order = PIPELINE_STEPS.map((s) => s.id);
      return order.indexOf(stepId) <= order.indexOf(completedThrough);
    },
    [completedThrough]
  );

  const handleSelectSample = async (id: string) => {
    setSelectedSampleId(id);
    await pipeline.selectSample(id);
  };

  const handleUpload = (doc: Parameters<typeof pipeline.setUploadedDocument>[0]) => {
    setSelectedSampleId(doc.id);
    pipeline.setUploadedDocument(doc);
  };

  const handleRunAll = async () => {
    setRunning(true);
    try {
      await pipeline.runAll();
    } finally {
      setRunning(false);
    }
  };

  const handleRunNext = async () => {
    setRunning(true);
    try {
      await pipeline.runNext();
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      <header className="border-b bg-white/80 backdrop-blur sticky top-0 z-10">
        <div className="mx-auto max-w-6xl px-4 py-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold tracking-tight">RAG Pipeline Explorer</h1>
            <p className="text-sm text-muted-foreground">
              문서수집 → 청킹 → 임베딩 → 벡터DB → 검색 → GPT 답변생성
            </p>
          </div>
          <div className="flex rounded-lg border p-1 bg-muted/30">
            <button
              type="button"
              onClick={() => pipeline.setMode('auto')}
              className={cn(
                'px-3 py-1.5 text-sm rounded-md transition-colors',
                pipeline.mode === 'auto' ? 'bg-white shadow-sm font-medium' : 'text-muted-foreground'
              )}
            >
              자동 실행
            </button>
            <button
              type="button"
              onClick={() => pipeline.setMode('manual')}
              className={cn(
                'px-3 py-1.5 text-sm rounded-md transition-colors',
                pipeline.mode === 'manual' ? 'bg-white shadow-sm font-medium' : 'text-muted-foreground'
              )}
            >
              단계별
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 space-y-6">
        <section className="rounded-xl border bg-white p-4 shadow-sm">
          <h2 className="text-sm font-semibold mb-3">파이프라인 흐름</h2>
          <PipelineFlow activeStep={pipeline.step === 'idle' ? 'collect' : pipeline.step === 'done' ? 'generate' : pipeline.step} completedThrough={completedThrough} />
        </section>

        <section className="rounded-xl border bg-white p-4 shadow-sm space-y-4">
          <h2 className="text-sm font-semibold">샘플 문서 선택 (REF)</h2>
          <SampleSelector
            selectedId={selectedSampleId}
            onSelect={handleSelectSample}
            onUpload={handleUpload}
            disabled={running}
          />

          <div className="grid gap-4 sm:grid-cols-3 pt-2 border-t">
            <label className="text-sm">
              <span className="text-muted-foreground text-xs">청크 크기</span>
              <input
                type="number"
                min={200}
                max={1500}
                value={pipeline.config.chunkSize}
                onChange={(e) =>
                  pipeline.setConfig({ ...pipeline.config, chunkSize: Number(e.target.value) })
                }
                className="mt-1 w-full rounded-md border px-3 py-2"
                disabled={running}
              />
            </label>
            <label className="text-sm">
              <span className="text-muted-foreground text-xs">오버랩</span>
              <input
                type="number"
                min={0}
                max={200}
                value={pipeline.config.chunkOverlap}
                onChange={(e) =>
                  pipeline.setConfig({ ...pipeline.config, chunkOverlap: Number(e.target.value) })
                }
                className="mt-1 w-full rounded-md border px-3 py-2"
                disabled={running}
              />
            </label>
            <label className="text-sm">
              <span className="text-muted-foreground text-xs">Top-K / 최대 청크</span>
              <div className="mt-1 flex gap-2">
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={pipeline.topK}
                  onChange={(e) => pipeline.setTopK(Number(e.target.value))}
                  className="w-full rounded-md border px-3 py-2"
                  disabled={running}
                  title="Top-K"
                />
                <input
                  type="number"
                  min={5}
                  max={100}
                  value={pipeline.config.maxChunks}
                  onChange={(e) =>
                    pipeline.setConfig({ ...pipeline.config, maxChunks: Number(e.target.value) })
                  }
                  className="w-full rounded-md border px-3 py-2"
                  disabled={running}
                  title="최대 청크"
                />
              </div>
            </label>
          </div>

          <label className="block text-sm">
            <span className="text-muted-foreground text-xs">RAG 질문</span>
            <input
              type="text"
              value={pipeline.query}
              onChange={(e) => pipeline.setQuery(e.target.value)}
              className="mt-1 w-full rounded-md border px-3 py-2"
              disabled={running}
              placeholder="예: 특허출원은 누가 할 수 있나요?"
            />
          </label>

          <div className="flex flex-wrap gap-2">
            {pipeline.mode === 'auto' ? (
              <button
                type="button"
                onClick={handleRunAll}
                disabled={!pipeline.document || running}
                className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50"
              >
                {running ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                파이프라인 실행
              </button>
            ) : (
              <button
                type="button"
                onClick={handleRunNext}
                disabled={!pipeline.document || running}
                className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50"
              >
                {running ? <Loader2 className="h-4 w-4 animate-spin" /> : <SkipForward className="h-4 w-4" />}
                {pipeline.step === 'idle' || pipeline.step === 'done' ? '1단계 시작' : '다음 단계'}
              </button>
            )}
            <button
              type="button"
              onClick={pipeline.resetPipeline}
              disabled={running}
              className="inline-flex items-center gap-2 rounded-md border px-4 py-2 text-sm disabled:opacity-50"
            >
              <RotateCcw className="h-4 w-4" />
              초기화
            </button>
          </div>

          {pipeline.error && (
            <p className="text-sm text-destructive rounded-md bg-destructive/10 p-3">{pipeline.error}</p>
          )}
        </section>

        <section className="space-y-3">
          <h2 className="text-sm font-semibold">단계별 상세 보기</h2>
          {PIPELINE_STEPS.map((s, i) => (
            <StepPanel
              key={s.id}
              stepId={s.id}
              stepNumber={i + 1}
              title={s.label}
              subtitle={s.description}
              expanded={pipeline.expandedSteps.has(s.id) || pipeline.step === s.id}
              active={pipeline.step === s.id}
              completed={isStepCompleted(s.id)}
              onToggle={() => pipeline.toggleStepExpanded(s.id)}
            >
              {s.id === 'collect' && <DocumentCollectStep document={pipeline.document} />}
              {s.id === 'chunk' && (
                <ChunkingStep chunks={pipeline.chunks} sourceCharCount={pipeline.document?.charCount} />
              )}
              {s.id === 'embed' && (
                <EmbeddingStep
                  chunks={pipeline.chunks}
                  progress={pipeline.embedProgress}
                  dimensions={pipeline.embedDimensions}
                  sampleVector={pipeline.vectors[0]?.embedding}
                />
              )}
              {s.id === 'store' && <VectorDbStep vectors={pipeline.vectors} />}
              {s.id === 'retrieve' && (
                <RetrievalStep
                  query={pipeline.query}
                  results={pipeline.retrievalResults}
                  hasQueryEmbedding={Boolean(pipeline.queryEmbedding)}
                />
              )}
              {s.id === 'generate' && (
                <GenerationStep
                  answer={pipeline.answer}
                  source={pipeline.answerSource}
                  contexts={pipeline.retrievalResults}
                />
              )}
            </StepPanel>
          ))}
        </section>
      </main>
    </div>
  );
}
