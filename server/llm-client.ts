import OpenAI from 'openai';

export function isOpenRouterKey(apiKey?: string): boolean {
  return Boolean(apiKey?.startsWith('sk-or-'));
}

export function getApiKey(): string | undefined {
  return process.env.OPENROUTER_API_KEY || process.env.OPENAI_API_KEY;
}

export function isPlaceholderApiKey(apiKey?: string): boolean {
  if (!apiKey) return true;
  return apiKey.includes('your-openrouter-key') || apiKey.includes('your-api-key');
}

export function createLlmClient(apiKey: string): OpenAI {
  const useOpenRouter =
    isOpenRouterKey(apiKey) || process.env.OPENAI_BASE_URL?.includes('openrouter.ai');

  const baseURL =
    process.env.OPENAI_BASE_URL ||
    (useOpenRouter ? 'https://openrouter.ai/api/v1' : undefined);

  return new OpenAI({
    apiKey,
    baseURL,
    defaultHeaders: useOpenRouter
      ? {
          'HTTP-Referer': process.env.OPENROUTER_SITE_URL || 'http://localhost:5177',
          'X-Title': process.env.OPENROUTER_APP_NAME || 'RAG Pipeline Explorer',
        }
      : undefined,
  });
}

export function resolveChatModel(apiKey: string, model?: string): string {
  const configured = model || process.env.CHAT_MODEL || 'gpt-4o-mini';
  if (isOpenRouterKey(apiKey) && !configured.includes('/')) {
    return `openai/${configured}`;
  }
  return configured;
}

export function resolveEmbeddingModel(apiKey: string, model?: string): string {
  const configured = model || process.env.EMBEDDING_MODEL || 'text-embedding-3-small';
  if (isOpenRouterKey(apiKey) && !configured.includes('/')) {
    return `openai/${configured}`;
  }
  return configured;
}

export function createMockEmbedding(text: string, dimensions = 64): number[] {
  const vector = new Array(dimensions).fill(0);
  for (let i = 0; i < text.length; i++) {
    const idx = i % dimensions;
    vector[idx] += text.charCodeAt(i) / 1000;
  }
  const norm = Math.sqrt(vector.reduce((sum, v) => sum + v * v, 0)) || 1;
  return vector.map((v) => v / norm);
}

export function buildMockAnswer(question: string, contexts: { text: string; chunkIndex: number }[]): string {
  const preview = contexts
    .slice(0, 2)
    .map((c) => `- [청크 ${c.chunkIndex + 1}] ${c.text.slice(0, 120)}…`)
    .join('\n');

  return `## 데모 답변 (API 키 미설정)

**질문:** ${question}

OpenRouter API 키가 설정되지 않아 로컬 데모 답변을 표시합니다.
\`.env\` 파일에 \`OPENROUTER_API_KEY\`를 추가하면 GPT 답변이 생성됩니다.

### 검색된 컨텍스트 요약
${preview || '- 검색된 컨텍스트 없음'}`;
}
