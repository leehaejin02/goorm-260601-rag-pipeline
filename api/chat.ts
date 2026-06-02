import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  buildMockAnswer,
  createLlmClient,
  getApiKey,
  isPlaceholderApiKey,
  resolveChatModel,
} from '../server/llm-client';

interface ContextInput {
  text: string;
  score: number;
  chunkIndex: number;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    if (req.method !== 'POST') {
      return res.status(405).json({ error: 'Method not allowed' });
    }

    const { question, contexts } = req.body as {
      question?: string;
      contexts?: ContextInput[];
    };

    if (!question?.trim()) {
      return res.status(400).json({ error: 'question is required' });
    }

    const safeContexts = contexts ?? [];
    const apiKey = getApiKey();

    if (isPlaceholderApiKey(apiKey)) {
      return res.json({
        answer: buildMockAnswer(question, safeContexts),
        model: 'mock-local',
        source: 'mock',
        message: 'OPENROUTER_API_KEY is not configured.',
      });
    }

    const contextBlock = safeContexts
      .map(
        (c, i) =>
          `[출처 ${i + 1} | 청크 ${c.chunkIndex + 1} | 유사도 ${(c.score * 100).toFixed(1)}%]\n${c.text}`
      )
      .join('\n\n');

    const prompt = `당신은 법률 문서 RAG 어시스턴트입니다.
아래 검색된 컨텍스트만 근거로 질문에 한국어로 답변하세요.
컨텍스트에 없는 내용은 추측하지 말고 "제공된 문서에서 확인할 수 없습니다"라고 답하세요.
답변 마지막에 참고한 청크 번호를 간단히 나열하세요.

## 질문
${question}

## 검색된 컨텍스트
${contextBlock || '(컨텍스트 없음)'}`;

    const client = createLlmClient(apiKey!);
    const model = resolveChatModel(apiKey!);
    const completion = await client.chat.completions.create({
      model,
      messages: [
        {
          role: 'system',
          content: 'You answer in Korean Markdown based only on provided context.',
        },
        { role: 'user', content: prompt },
      ],
      temperature: 0.3,
    });

    const answer = completion.choices[0]?.message?.content?.trim() || '답변을 생성하지 못했습니다.';

    return res.json({
      answer,
      model,
      source: 'openrouter',
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Chat failed';
    console.error('[chat]', message);

    const { question, contexts } = req.body as {
      question?: string;
      contexts?: ContextInput[];
    };

    if (question?.trim()) {
      return res.json({
        answer: buildMockAnswer(question, contexts ?? []),
        model: 'mock-fallback',
        source: 'mock',
        message,
      });
    }

    return res.status(500).json({ error: message });
  }
}
