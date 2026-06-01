import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  createLlmClient,
  createMockEmbedding,
  isPlaceholderApiKey,
  resolveEmbeddingModel,
  getApiKey,
} from '../server/llm-client';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { texts } = req.body as { texts?: string[] };
  if (!texts?.length) {
    return res.status(400).json({ error: 'texts array is required' });
  }

  const apiKey = getApiKey();

  if (isPlaceholderApiKey(apiKey)) {
    const embeddings = texts.map((text) => createMockEmbedding(text));
    return res.json({
      embeddings,
      dimensions: embeddings[0]?.length ?? 64,
      model: 'mock-local',
      source: 'mock',
      message: 'OPENROUTER_API_KEY is not configured. Using mock embeddings.',
    });
  }

  try {
    const client = createLlmClient(apiKey!);
    const model = resolveEmbeddingModel(apiKey!);
    const response = await client.embeddings.create({ model, input: texts });
    const embeddings = response.data
      .sort((a, b) => a.index - b.index)
      .map((item) => item.embedding);

    return res.json({
      embeddings,
      dimensions: embeddings[0]?.length ?? 0,
      model,
      source: 'openrouter',
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Embedding failed';
    console.warn('[embed] failed, using mock:', message);
    const embeddings = texts.map((text) => createMockEmbedding(text));
    return res.json({
      embeddings,
      dimensions: embeddings[0]?.length ?? 64,
      model: 'mock-fallback',
      source: 'mock',
      message,
    });
  }
}
