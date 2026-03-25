import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import path from 'path';
import { upload, UPLOAD_DIR } from './middleware/upload';
import notesRouter from './routes/notes';

const app = express();
const PORT = parseInt(process.env.PORT ?? '3001', 10);

// ── Middleware ──────────────────────────────────────────────────────────────
app.use(
  cors({
    origin: (origin, callback) => {
      const allowed = [
        'http://localhost:5173',
        'http://127.0.0.1:5173',
        process.env.FRONTEND_URL,
      ].filter(Boolean) as string[];
      // Allow any vercel.app subdomain and the explicit FRONTEND_URL
      if (!origin || allowed.includes(origin) || /\.vercel\.app$/.test(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true,
  }),
);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ── Static file serving for uploads ────────────────────────────────────────
app.use('/uploads', express.static(UPLOAD_DIR));

// ── Routes ──────────────────────────────────────────────────────────────────
app.use('/api/notes', notesRouter);

// Top-level upload route (also accessible via /api/upload)
app.post(
  '/api/upload',
  upload.single('file'),
  (req: Request, res: Response) => {
    if (!req.file) {
      res.status(400).json({ error: 'No file uploaded' });
      return;
    }
    const url = `/uploads/${req.file.filename}`;
    res.status(201).json({
      url,
      filename: req.file.filename,
      mimetype: req.file.mimetype,
      size: req.file.size,
    });
  },
);

// ── Health check ─────────────────────────────────────────────────────────────
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ── 404 handler ───────────────────────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// ── Error handler ─────────────────────────────────────────────────────────────
// eslint-disable-next-line @typescript-eslint/no-unused-vars
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error('[error]', err.message);
  if (err.message.includes('Unsupported file type')) {
    res.status(415).json({ error: err.message });
    return;
  }
  if (err.message.includes('File too large')) {
    res.status(413).json({ error: 'File exceeds 100 MB limit' });
    return;
  }
  res.status(500).json({ error: 'Internal server error' });
});

// ── Start ─────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`WriteNoise API listening on http://localhost:${PORT}`);
});

export default app;
