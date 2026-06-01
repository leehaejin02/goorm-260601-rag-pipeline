import cors from 'cors';
import express from 'express';
import embedHandler from '../api/embed';
import chatHandler from '../api/chat';

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json({ limit: '4mb' }));

function wrapVercelHandler(
  handler: (req: express.Request, res: express.Response) => Promise<unknown>
) {
  return async (req: express.Request, res: express.Response) => {
    try {
      await handler(req as never, res as never);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Internal server error';
      res.status(500).json({ error: message });
    }
  };
}

app.post('/api/embed', wrapVercelHandler(embedHandler as never));
app.post('/api/chat', wrapVercelHandler(chatHandler as never));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.listen(PORT, () => {
  console.log(`Dev API server running at http://localhost:${PORT}`);
});
