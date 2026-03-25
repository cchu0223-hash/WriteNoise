import { Router, Request, Response, NextFunction } from 'express';
import { eq, desc } from 'drizzle-orm';
import { db } from '../db';
import { notes, type NewNote } from '../db/schema';
import { upload } from '../middleware/upload';
import path from 'path';

const router = Router();

// ── GET /api/notes ────────────────────────────────────────────────────────────

router.get('/', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const allNotes = await db
      .select()
      .from(notes)
      .orderBy(desc(notes.updatedAt));
    res.json(allNotes);
  } catch (err) {
    next(err);
  }
});

// ── POST /api/notes ───────────────────────────────────────────────────────────

router.post('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { content, backgroundUrl, weatherConfig } = req.body as {
      content: string;
      backgroundUrl?: string;
      weatherConfig?: Record<string, unknown>;
    };

    if (typeof content !== 'string') {
      res.status(400).json({ error: '`content` is required and must be a string' });
      return;
    }

    const payload: NewNote = {
      content,
      backgroundUrl: backgroundUrl ?? null,
      weatherConfig: weatherConfig ?? null,
    };

    const [created] = await db.insert(notes).values(payload).returning();
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

// ── PUT /api/notes/:id ────────────────────────────────────────────────────────

router.put('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    if (isNaN(id)) {
      res.status(400).json({ error: 'Invalid note id' });
      return;
    }

    const { content, backgroundUrl, weatherConfig } = req.body as {
      content?: string;
      backgroundUrl?: string | null;
      weatherConfig?: Record<string, unknown>;
    };

    const updateData: Partial<NewNote> & { updatedAt?: Date } = {
      updatedAt: new Date(),
    };
    if (content !== undefined) updateData.content = content;
    if (backgroundUrl !== undefined) updateData.backgroundUrl = backgroundUrl;
    if (weatherConfig !== undefined) updateData.weatherConfig = weatherConfig;

    const [updated] = await db
      .update(notes)
      .set(updateData)
      .where(eq(notes.id, id))
      .returning();

    if (!updated) {
      res.status(404).json({ error: 'Note not found' });
      return;
    }
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

// ── DELETE /api/notes/:id ─────────────────────────────────────────────────────

router.delete('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    if (isNaN(id)) {
      res.status(400).json({ error: 'Invalid note id' });
      return;
    }

    const [deleted] = await db
      .delete(notes)
      .where(eq(notes.id, id))
      .returning();

    if (!deleted) {
      res.status(404).json({ error: 'Note not found' });
      return;
    }
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

// ── POST /api/upload ──────────────────────────────────────────────────────────

router.post(
  '/upload',
  upload.single('file'),
  (req: Request, res: Response, next: NextFunction) => {
    try {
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
    } catch (err) {
      next(err);
    }
  },
);

export default router;
