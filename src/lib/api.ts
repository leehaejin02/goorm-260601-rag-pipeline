import type {
  ChatResponse,
  EmbedResponse,
  RetrievalResult,
  SampleDocument,
  SampleManifestEntry,
} from '@/types/rag';
import { createMockEmbedding } from '@/lib/vector-store';

const BATCH_SIZE = 20;

async function parseError(res: Response): Promise<string> {
  try {
    const data = (await res.json()) as { error?: string };
    return data.error || res.statusText;
  } catch {
    return res.statusText;
  }
}

export async function fetchSampleManifest(): Promise<SampleManifestEntry[]> {
  const res = await fetch('/samples/manifest.json');
  if (!res.ok) throw new Error('샘플 목록을 불러올 수 없습니다.');
  return res.json();
}

export async function loadSampleDocument(id: string): Promise<SampleDocument> {
  const res = await fetch(`/samples/${id}.json`);
  if (!res.ok) throw new Error('샘플 문서를 불러올 수 없습니다.');
  return res.json();
}

export async function embedTexts(texts: string[], onProgress?: (pct: number) => void): Promise<EmbedResponse> {
  const allEmbeddings: number[][] = [];

  for (let i = 0; i < texts.length; i += BATCH_SIZE) {
    const batch = texts.slice(i, i + BATCH_SIZE);
    const res = await fetch('/api/embed', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ texts: batch }),
    });

    if (!res.ok) {
      throw new Error(await parseError(res));
    }

    const data = (await res.json()) as EmbedResponse;
    allEmbeddings.push(...data.embeddings);
    onProgress?.(Math.round(((i + batch.length) / texts.length) * 100));
  }

  const first = allEmbeddings[0] ?? createMockEmbedding('fallback');
  return {
    embeddings: allEmbeddings,
    dimensions: first.length,
    model: 'batched',
    source: 'openrouter',
  };
}

export async function embedQuery(text: string): Promise<EmbedResponse> {
  const res = await fetch('/api/embed', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ texts: [text] }),
  });

  if (!res.ok) {
    throw new Error(await parseError(res));
  }

  return res.json();
}

export async function generateAnswer(
  question: string,
  contexts: RetrievalResult[]
): Promise<ChatResponse> {
  const res = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      question,
      contexts: contexts.map((c) => ({
        text: c.text,
        score: c.score,
        chunkIndex: c.chunkIndex,
      })),
    }),
  });

  if (!res.ok) {
    throw new Error(await parseError(res));
  }

  return res.json();
}

export async function parsePdfFile(file: File): Promise<string> {
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url
  ).toString();

  const buffer = await file.arrayBuffer();
  const pdf = await pdfjs.getDocument({ data: buffer }).promise;
  const pages: string[] = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const text = content.items
      .map((item) => ('str' in item ? item.str : ''))
      .join(' ');
    pages.push(text);
  }

  return pages.join('\n\n').trim();
}

export function buildUploadedDocument(file: File, text: string): SampleDocument {
  return {
    id: `upload-${Date.now()}`,
    title: file.name,
    description: '사용자 업로드 PDF',
    fileName: file.name,
    text,
    charCount: text.length,
  };
}
