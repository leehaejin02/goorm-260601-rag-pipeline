# RAG Pipeline Explorer

바이브 코딩 입문자를 위한 **RAG(Retrieval-Augmented Generation) 파이프라인 시각화** 웹 앱입니다.

6단계(문서수집 → 청킹 → 임베딩 → 벡터DB → 검색 → GPT 답변생성)를 화면에서 구분해 보여 주며, 각 단계의 입력·출력과 연관성을 한눈에 이해할 수 있습니다. `REF/` 폴더의 샘플 문서(특허법 PDF)로 바로 실습할 수 있습니다.

**Repository:** https://github.com/leehaejin02/goorm-260601-rag-pipeline

---

## 프로젝트 주요 내용

### 목적

RAG 파이프라인의 각 단계가 **무엇을 하고, 어떤 데이터를 다음 단계로 넘기는지** 입문자 눈높이에서 시각화합니다.

### RAG 6단계

| 단계 | 설명 | 실행 위치 |
|------|------|-----------|
| 1. 문서수집 | REF 샘플 또는 PDF 업로드로 원문 로드 | 브라우저 |
| 2. 청킹 | 고정 크기 + 오버랩으로 텍스트 분할 | 브라우저 |
| 3. 임베딩 | OpenRouter `text-embedding-3-small`로 벡터 변환 | Vercel API |
| 4. 벡터DB | 인메모리 VectorStore에 적재 (테이블 시각화) | 브라우저 |
| 5. 검색 | 질문 임베딩 + 코사인 유사도 Top-K | 브라우저 |
| 6. GPT 답변 | 검색된 컨텍스트 기반 GPT 답변 생성 | Vercel API |

### 주요 기능

- **PipelineFlow 스텝퍼** — 6단계 진행 상태와 단계 간 연결 표시
- **단계별 아코디언 패널** — 각 단계의 중간 결과(청크 카드, 유사도 점수, GPT 답변 등) 확인
- **실행 모드**
  - **자동 실행:** 샘플 선택 후 1→6단계 연속 실행
  - **단계별:** "다음 단계" 버튼으로 단계마다 진행
- **REF 샘플 문서** — `manifest.json` 기반 카드 UI (현재: 특허법)
- **PDF 직접 업로드** — `pdfjs-dist`로 클라이언트 파싱 (선택)
- **OpenRouter 연동** — 임베딩·GPT 호출 (API 키 없을 시 mock 데모)

### 기술 스택

- **Frontend:** React 18, Vite 6, TypeScript, Tailwind CSS
- **Backend:** Vercel Serverless Functions (`/api/embed`, `/api/chat`) + 로컬 Express dev API
- **LLM/Embedding:** [OpenRouter](https://openrouter.ai/)
- **배포:** GitHub + Vercel

---

## 오류 수정 사항

### 자동 실행 시 "청크가 없습니다. 먼저 청킹을 실행하세요." (2025-06-01)

**증상**

특허법 샘플 선택 후 **파이프라인 실행**(자동 모드)을 누르면, 청킹 직후 임베딩 단계에서 위 오류가 발생했습니다.

**원인**

React **stale state** 문제였습니다. `runAll`이 6단계를 한 번에 연속 실행할 때:

1. `runChunk()` → `setChunks(결과)` 호출
2. 바로 이어서 `runEmbed()` 실행
3. `setChunks`는 **다음 렌더링**에 반영되므로, `runEmbed`가 참조하는 `chunks`는 여전히 **빈 배열 `[]`**

단계별 모드는 버튼 클릭마다 리렌더링이 일어나 이 문제가 드러나지 않았습니다.

**수정**

`src/hooks/useRagPipeline.ts`에 `runPipelineAuto`를 추가했습니다. 자동 실행 시 단계 간 데이터를 React state가 아닌 **로컬 변수**로 전달합니다.

```
chunkResult → embedTexts → vectorRecords → searchVectors → generateAnswer
```

### Vercel 배포 시 `/api/embed` 500 — FUNCTION_INVOCATION_FAILED (2025-06-01)

**증상**

Vercel 배포 URL([goorm-260601-rag-pipeline.vercel.app](https://goorm-260601-rag-pipeline.vercel.app/))에서 3단계(임베딩) 실행 시 `500` / `FUNCTION_INVOCATION_FAILED` 발생.

**원인**

`package.json`의 `"type": "module"` 설정 때문에 Vercel Serverless Functions가 ESM/CJS 충돌로 **함수 시작 단계에서 크래시**했습니다. OpenRouter API 오류가 아니라 런타임 모듈 로딩 실패였습니다.

**수정**

- `package.json`에서 `"type": "module"` 제거 (형제 프로젝트 `data-explorer-ai`와 동일 패턴)
- `api/embed.ts`, `api/chat.ts`에 최상위 `try/catch` 추가

---

## 빠른 시작

```bash
# 의존성 설치
npm install

# REF PDF → public/samples 추출
npm run extract-samples

# 환경 변수 설정
cp .env.example .env
# .env 에 OPENROUTER_API_KEY 입력

# 개발 서버 (Vite :5177 + API :3000)
npm run dev
```

브라우저에서 http://localhost:5177 을 열고, 샘플 문서를 선택한 뒤 **파이프라인 실행**을 누르세요.

---

## REF 샘플 문서 추가

1. PDF 파일을 `REF/` 폴더에 넣습니다.
2. `npm run extract-samples` 를 실행합니다.
3. `public/samples/manifest.json` 이 갱신되며 UI에 새 샘플이 표시됩니다.

---

## 환경 변수

| 변수 | 설명 |
|------|------|
| `OPENROUTER_API_KEY` | OpenRouter API 키 (`sk-or-v1-...`) |
| `OPENROUTER_SITE_URL` | 배포 URL (로컬: `http://localhost:5177`) |
| `OPENROUTER_APP_NAME` | OpenRouter 앱 이름 |
| `EMBEDDING_MODEL` | 기본: `openai/text-embedding-3-small` |
| `CHAT_MODEL` | 기본: `openai/gpt-4o-mini` |

API 키가 없으면 **mock 임베딩/답변**으로 데모가 동작합니다.

---

## Vercel 배포

1. [Vercel](https://vercel.com)에서 GitHub 저장소 Import
2. Framework Preset: **Vite**
3. Environment Variables에 `OPENROUTER_API_KEY`, `OPENROUTER_SITE_URL`(배포 URL), `OPENROUTER_APP_NAME` 설정
4. Deploy

`vercel.json` 이 SPA 라우팅과 `/api/*` Serverless Functions(maxDuration 60s)를 설정합니다.

---

## 프로젝트 구조

```
├── REF/                 # 원본 PDF (특허법 등)
├── public/samples/      # 추출된 JSON + manifest
├── api/                 # Vercel Serverless (embed, chat)
├── server/              # LLM 클라이언트, 로컬 dev API
├── scripts/             # PDF → JSON 추출
└── src/
    ├── components/      # UI (PipelineFlow, Step 패널)
    ├── hooks/           # useRagPipeline
    └── lib/             # chunker, vector-store, api
```

---

## 라이선스

MIT
