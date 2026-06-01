import { useCallback, useState } from 'react';
import { chunkText } from '@/lib/chunker';
import {
  embedQuery,
  embedTexts,
  generateAnswer,
  loadSampleDocument,
} from '@/lib/api';
import { searchVectors } from '@/lib/vector-store';
import type {
  ChunkingConfig,
  PipelineMode,
  PipelineStep,
  RetrievalResult,
  SampleDocument,
  TextChunk,
  VectorRecord,
} from '@/types/rag';

const DEFAULT_CONFIG: ChunkingConfig = {
  chunkSize: 500,
  chunkOverlap: 50,
  maxChunks: 50,
};

const DEFAULT_QUERY = '특허출원은 누가 할 수 있나요?';

const STEP_ORDER: PipelineStep[] = [
  'collect',
  'chunk',
  'embed',
  'store',
  'retrieve',
  'generate',
];

function nextStep(current: PipelineStep): PipelineStep | null {
  const idx = STEP_ORDER.indexOf(current);
  if (idx === -1 || idx >= STEP_ORDER.length - 1) return null;
  return STEP_ORDER[idx + 1];
}

export function useRagPipeline() {
  const [mode, setMode] = useState<PipelineMode>('auto');
  const [step, setStep] = useState<PipelineStep>('idle');
  const [error, setError] = useState<string | null>(null);
  const [config, setConfig] = useState<ChunkingConfig>(DEFAULT_CONFIG);
  const [topK, setTopK] = useState(3);
  const [query, setQuery] = useState(DEFAULT_QUERY);

  const [document, setDocument] = useState<SampleDocument | null>(null);
  const [chunks, setChunks] = useState<TextChunk[]>([]);
  const [vectors, setVectors] = useState<VectorRecord[]>([]);
  const [embedProgress, setEmbedProgress] = useState(0);
  const [embedDimensions, setEmbedDimensions] = useState(0);
  const [queryEmbedding, setQueryEmbedding] = useState<number[] | null>(null);
  const [retrievalResults, setRetrievalResults] = useState<RetrievalResult[]>([]);
  const [answer, setAnswer] = useState<string | null>(null);
  const [answerSource, setAnswerSource] = useState<'openrouter' | 'mock' | null>(null);
  const [expandedSteps, setExpandedSteps] = useState<Set<PipelineStep>>(new Set());

  const expandStep = useCallback((s: PipelineStep) => {
    setExpandedSteps((prev) => new Set([...prev, s]));
  }, []);

  const resetPipeline = useCallback(() => {
    setStep('idle');
    setError(null);
    setChunks([]);
    setVectors([]);
    setEmbedProgress(0);
    setEmbedDimensions(0);
    setQueryEmbedding(null);
    setRetrievalResults([]);
    setAnswer(null);
    setAnswerSource(null);
    setExpandedSteps(new Set());
  }, []);

  const selectSample = useCallback(
    async (sampleId: string) => {
      resetPipeline();
      const doc = await loadSampleDocument(sampleId);
      setDocument(doc);
    },
    [resetPipeline]
  );

  const setUploadedDocument = useCallback(
    (doc: SampleDocument) => {
      resetPipeline();
      setDocument(doc);
    },
    [resetPipeline]
  );

  /** 자동 실행 시 단계 간 stale state 방지 — 로컬 변수로 데이터 전달 */
  const runPipelineAuto = useCallback(
    async (doc: SampleDocument) => {
      setError(null);

      // 1. 문서수집
      setStep('collect');
      expandStep('collect');

      // 2. 청킹
      const chunkResult = chunkText(doc.text, config);
      setChunks(chunkResult);
      setStep('chunk');
      expandStep('chunk');

      if (chunkResult.length === 0) {
        throw new Error('청킹 결과가 비어 있습니다. 문서 내용을 확인하세요.');
      }

      // 3. 임베딩
      setStep('embed');
      expandStep('embed');
      setEmbedProgress(0);

      const embedResponse = await embedTexts(
        chunkResult.map((c) => c.text),
        setEmbedProgress
      );

      const vectorRecords: VectorRecord[] = chunkResult.map((chunk, i) => ({
        id: `vec-${chunk.id}`,
        chunkId: chunk.id,
        chunkIndex: chunk.index,
        text: chunk.text,
        embedding: embedResponse.embeddings[i] ?? [],
      }));

      setVectors(vectorRecords);
      setEmbedDimensions(embedResponse.dimensions);
      setEmbedProgress(100);

      // 4. 벡터DB 저장
      setStep('store');
      expandStep('store');

      // 5. 검색
      if (!query.trim()) throw new Error('질문을 입력하세요.');

      setStep('retrieve');
      expandStep('retrieve');

      const queryEmbedRes = await embedQuery(query);
      const qEmb = queryEmbedRes.embeddings[0] ?? [];
      setQueryEmbedding(qEmb);

      const results = searchVectors(qEmb, vectorRecords, topK);
      setRetrievalResults(results);

      // 6. 답변 생성
      setStep('generate');
      expandStep('generate');

      const chatResponse = await generateAnswer(query, results);
      setAnswer(chatResponse.answer);
      setAnswerSource(chatResponse.source);
      setStep('done');
      expandStep('done');
    },
    [config, query, topK, expandStep]
  );

  const runCollect = useCallback(async () => {
    if (!document) throw new Error('문서를 먼저 선택하세요.');
    setStep('collect');
    expandStep('collect');
  }, [document, expandStep]);

  const runChunk = useCallback(async () => {
    if (!document) throw new Error('문서를 먼저 선택하세요.');
    const result = chunkText(document.text, config);
    setChunks(result);
    setStep('chunk');
    expandStep('chunk');
    return result;
  }, [document, config, expandStep]);

  const runEmbed = useCallback(
    async (inputChunks?: TextChunk[]) => {
      const targetChunks = inputChunks ?? chunks;
      if (targetChunks.length === 0) {
        throw new Error('청크가 없습니다. 먼저 청킹을 실행하세요.');
      }

      setStep('embed');
      expandStep('embed');
      setEmbedProgress(0);

      const response = await embedTexts(
        targetChunks.map((c) => c.text),
        setEmbedProgress
      );

      const records: VectorRecord[] = targetChunks.map((chunk, i) => ({
        id: `vec-${chunk.id}`,
        chunkId: chunk.id,
        chunkIndex: chunk.index,
        text: chunk.text,
        embedding: response.embeddings[i] ?? [],
      }));

      setVectors(records);
      setEmbedDimensions(response.dimensions);
      setEmbedProgress(100);
      return records;
    },
    [chunks, expandStep]
  );

  const runStore = useCallback(async () => {
    if (vectors.length === 0) throw new Error('벡터가 없습니다. 먼저 임베딩을 실행하세요.');
    setStep('store');
    expandStep('store');
  }, [vectors.length, expandStep]);

  const runRetrieve = useCallback(
    async (inputVectors?: VectorRecord[]): Promise<RetrievalResult[]> => {
      const targetVectors = inputVectors ?? vectors;
      if (targetVectors.length === 0) throw new Error('벡터 DB가 비어 있습니다.');
      if (!query.trim()) throw new Error('질문을 입력하세요.');

      setStep('retrieve');
      expandStep('retrieve');

      const embedRes = await embedQuery(query);
      const qEmb = embedRes.embeddings[0] ?? [];
      setQueryEmbedding(qEmb);

      const results = searchVectors(qEmb, targetVectors, topK);
      setRetrievalResults(results);
      return results;
    },
    [vectors, query, topK, expandStep]
  );

  const runGenerate = useCallback(
    async (contexts?: RetrievalResult[]) => {
      setStep('generate');
      expandStep('generate');

      const resolvedContexts =
        contexts ?? (retrievalResults.length > 0 ? retrievalResults : await runRetrieve());

      const response = await generateAnswer(query, resolvedContexts);
      setAnswer(response.answer);
      setAnswerSource(response.source);
      setStep('done');
      expandStep('done');
    },
    [retrievalResults, query, runRetrieve, expandStep]
  );

  const executeStep = useCallback(
    async (target: PipelineStep) => {
      setError(null);
      try {
        switch (target) {
          case 'collect':
            await runCollect();
            break;
          case 'chunk':
            await runChunk();
            break;
          case 'embed':
            await runEmbed();
            break;
          case 'store':
            await runStore();
            break;
          case 'retrieve':
            await runRetrieve();
            break;
          case 'generate':
            await runGenerate();
            break;
          default:
            break;
        }
      } catch (err) {
        setStep('error');
        setError(err instanceof Error ? err.message : '파이프라인 실행 중 오류');
        throw err;
      }
    },
    [runCollect, runChunk, runEmbed, runStore, runRetrieve, runGenerate]
  );

  const runAll = useCallback(async () => {
    if (!document) {
      setError('샘플 문서를 먼저 선택하세요.');
      return;
    }

    resetPipeline();
    setDocument(document);

    try {
      if (mode === 'auto') {
        await runPipelineAuto(document);
      } else {
        await executeStep('collect');
      }
    } catch (err) {
      setStep('error');
      setError(err instanceof Error ? err.message : '파이프라인 실행 중 오류');
    }
  }, [document, resetPipeline, mode, runPipelineAuto, executeStep]);

  const runNext = useCallback(async () => {
    if (!document) {
      setError('샘플 문서를 먼저 선택하세요.');
      return;
    }

    const current = step === 'idle' ? null : step;
    const target = current === null || current === 'done' ? 'collect' : nextStep(current);

    if (!target) return;

    if (current === null || current === 'done') {
      resetPipeline();
      setDocument(document);
    }

    try {
      await executeStep(target);
    } catch {
      /* handled in executeStep */
    }
  }, [document, step, resetPipeline, executeStep]);

  const toggleStepExpanded = useCallback((s: PipelineStep) => {
    setExpandedSteps((prev) => {
      const next = new Set(prev);
      if (next.has(s)) next.delete(s);
      else next.add(s);
      return next;
    });
  }, []);

  return {
    mode,
    setMode,
    step,
    error,
    config,
    setConfig,
    topK,
    setTopK,
    query,
    setQuery,
    document,
    chunks,
    vectors,
    embedProgress,
    embedDimensions,
    queryEmbedding,
    retrievalResults,
    answer,
    answerSource,
    expandedSteps,
    selectSample,
    setUploadedDocument,
    resetPipeline,
    runAll,
    runNext,
    executeStep,
    toggleStepExpanded,
  };
}
