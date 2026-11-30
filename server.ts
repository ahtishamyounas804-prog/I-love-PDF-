import 'dotenv/config';
import express from 'express';
import path from 'path';
import {fileURLToPath} from 'url';
import {GoogleGenAI} from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.json({limit: '4mb'}));

app.post('/api/ai/pdf', async (req, res) => {
  try {
    const {mode, text, targetLanguage, summaryLength} = req.body as {
      mode: 'summarize' | 'translate';
      text: string;
      targetLanguage?: string;
      summaryLength?: 'concise' | 'detailed' | 'bullets';
    };

    if (!text || typeof text !== 'string' || !text.trim()) {
      res.status(400).json({error: 'No extracted PDF text was provided.'});
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured in server environment secrets. Add GEMINI_API_KEY to enable AI processing.',
      });
      return;
    }

    const ai = new GoogleGenAI({apiKey});
    const clippedText = text.slice(0, 45000);

    const prompt =
      mode === 'translate'
        ? `Translate the following PDF document text accurately into ${targetLanguage || 'Spanish'}. Preserve headings, bullet lists, paragraphs, and formatting structure in clean Markdown.\n\nDocument text:\n${clippedText}`
        : `Summarize the following PDF document text (${summaryLength || 'concise'} style). Include a clear title, executive takeaway, and structured key points in clean Markdown.\n\nDocument text:\n${clippedText}`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
    });

    const resultText = response.text?.trim();
    if (!resultText) {
      res.status(502).json({error: 'AI service returned an empty response.'});
      return;
    }

    res.json({result: resultText});
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : 'Unexpected server error while processing PDF with AI.';
    res.status(500).json({error: message});
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`iLovePDF clone server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
