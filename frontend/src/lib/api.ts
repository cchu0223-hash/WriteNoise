import axios from 'axios';
import type {
  Note,
  CreateNotePayload,
  UpdateNotePayload,
  UploadResponse,
} from '../types';

const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';

const client = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

// ── Notes ──────────────────────────────────────────────────────────────────────

export async function fetchNotes(): Promise<Note[]> {
  const res = await client.get<Note[]>('/api/notes');
  return res.data;
}

export async function createNote(payload: CreateNotePayload): Promise<Note> {
  const res = await client.post<Note>('/api/notes', payload);
  return res.data;
}

export async function updateNote(
  id: number,
  payload: UpdateNotePayload,
): Promise<Note> {
  const res = await client.put<Note>(`/api/notes/${id}`, payload);
  return res.data;
}

export async function deleteNote(id: number): Promise<void> {
  await client.delete(`/api/notes/${id}`);
}

// ── Upload ─────────────────────────────────────────────────────────────────────

export async function uploadFile(file: File): Promise<UploadResponse> {
  const form = new FormData();
  form.append('file', file);
  const res = await client.post<UploadResponse>('/api/upload', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
}

export function buildFileUrl(path: string): string {
  if (path.startsWith('http')) return path;
  return `${BASE_URL}${path}`;
}
