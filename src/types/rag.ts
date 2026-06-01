export type PipelineStep =
  | 'idle'
  | 'collect'
  | 'chunk'
  | 'embed'
  | 'store'
  | 'retrieve'
  | 'generate'
  | 'done'
  | 'error';

export type PipelineMode = 'auto' | 'manual';

export interface SampleManifestEntry {
  id: string;
  title: string;
  description: string;
  fileName: string;
  charCount: number;
}

export interface SampleDocument {
  id: string;
  title: string;
  description: string;
  fileName: string;
  text: string;
  charCount: number;
}

export interface TextChunk {
  id: string;
  index: number;
  text: string;
  charCount: number;
}

export interface VectorRecord {
  id: string;
  chunkId: string;
  chunkIndex: number;
  text: string;
  embedding: number[];
}

export interface RetrievalResult {
  chunkId: string;
  chunkIndex: number;
  text: string;
  score: number;
}

export interface ChunkingConfig {
  chunkSize: number;
  chunkOverlap: number;
  maxChunks: number;
}

export interface EmbedResponse {
  embeddings: number[][];
  dimensions: number;
  model: string;
  source: 'openrouter' | 'mock';
  message?: string;
}

export interface ChatResponse {
  answer: string;
  model: string;
  source: 'openrouter' | 'mock';
  message?: string;
}

export interface PipelineState {
  step: PipelineStep;
  mode: PipelineMode;
  error: string | null;
  document: SampleDocument | null;
  chunks: TextChunk[];
  vectors: VectorRecord[];
  embedProgress: number;
  embedDimensions: number;
  query: string;
  queryEmbedding: number[] | null;
  retrievalResults: RetrievalResult[];
  answer: string | null;
  expandedSteps: Set<PipelineStep>;
}

export const PIPELINE_STEPS: { id: PipelineStep; label: string; description: string }[] = [
  { id: 'collect', label: '문서수집', description: 'REF 샘플 또는 업로드 문서 로드' },
  { id: 'chunk', label: '청킹', description: '문서를 검색 가능한 조각으로 분할' },
  { id: 'embed', label: '임베딩', description: 'OpenRouter로 벡터 변환' },
  { id: 'store', label: '벡터DB', description: '인메모리 벡터 저장소에 적재' },
  { id: 'retrieve', label: '검색', description: '질문과 유사한 청크 검색' },
  { id: 'generate', label: '답변생성', description: 'GPT가 컨텍스트 기반 답변 생성' },
];
