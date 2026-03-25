# WriteNoise — Ambient Rain Editor

A full-stack ambient writing app with a WebGL rain-on-glass shader, weather controls, and a minimal text editor that auto-saves notes to PostgreSQL.

---

## Tech Stack

| Layer     | Technology |
|-----------|------------|
| Frontend  | React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui (Radix), Framer Motion |
| Shader    | WebGL / GLSL — Heartfelt-inspired rain glass effect |
| Backend   | Node.js, Express, TypeScript |
| Database  | PostgreSQL + Drizzle ORM |

---

## Prerequisites

- Node.js 18+
- PostgreSQL 14+ running locally (or a connection string to a hosted instance)

---

## Setup

### 1. Database

```bash
# Create the database
psql -U postgres -c "CREATE DATABASE writenoise;"
```

### 2. Backend

```bash
cd backend

# Copy and edit environment variables
cp .env.example .env
# Edit .env: set DATABASE_URL if different from the default

npm install

# Push schema to the database (creates the notes table)
npm run db:push

# Start in dev mode (hot-reload via tsx watch)
npm run dev
```

The API will start at **http://localhost:3001**.

### 3. Frontend

```bash
cd frontend

# Copy env
cp .env.example .env

npm install

# Start Vite dev server
npm run dev
```

Open **http://localhost:5173** in your browser.

---

## Environment Variables

### `backend/.env`

| Variable       | Default                                                    | Description              |
|----------------|------------------------------------------------------------|--------------------------|
| `DATABASE_URL` | `postgresql://postgres:postgres@localhost:5432/writenoise` | Postgres connection URL  |
| `PORT`         | `3001`                                                     | API server port          |
| `FRONTEND_URL` | `http://localhost:5173`                                    | Allowed CORS origin      |

### `frontend/.env`

| Variable        | Default                   | Description       |
|-----------------|---------------------------|-------------------|
| `VITE_API_URL`  | `http://localhost:3001`   | Backend base URL  |

---

## Features

### Rain Glass Shader (WebGL)

The shader (`frontend/src/shaders/rain.frag.ts`) implements a Heartfelt-inspired rain-on-glass effect:

- **Grid-based droplet lifecycle** — each grid cell owns one main droplet. The droplet oscillates (sine wave), accumulating at rest then sliding when "heavy".
- **UV refraction** — the droplet's SDF normal offsets the UV used to sample the background texture, creating realistic lens distortion.
- **Three scale layers** — large, medium, and micro drops for visual depth.
- **Trailing moisture** — fading moisture streaks follow each sliding drop downward.
- **Static micro-drops** — scattered tiny stationary drops for additional texture.
- **Weather variants**: Rain / Snow / Hail / Fog — each with distinct visual logic.

### Weather Control Panel

Floating glass-morphism panel (bottom-right) with:
- Weather type selector: Rain, Snow, Hail, Fog
- Sliders: Intensity (0–1), Fog (0–1), Refraction (0–2)
- Framer Motion expand/collapse animation

### Text Editor

- `contenteditable` editor with placeholder text
- Auto-saves to backend 500 ms after typing stops
- Explicit Save button with animated status indicator
- Loads note content when restoring from sidebar

### Notes Sidebar

- Lists all saved notes with weather badge + timestamp
- Click a note to restore it into the editor (also restores weather config)
- Evaporation animation on delete: blur → float → fade

### Background Upload

- Upload any image or video as the full-screen background
- Video backgrounds are re-uploaded to the WebGL texture every animation frame
- Shader refracts/samples the uploaded texture instead of the built-in gradient

---

## API Reference

| Method | Path                | Body                              | Description              |
|--------|---------------------|-----------------------------------|--------------------------|
| GET    | `/api/notes`        | —                                 | List all notes           |
| POST   | `/api/notes`        | `{ content, weatherConfig? }`     | Create a note            |
| PUT    | `/api/notes/:id`    | `{ content?, weatherConfig? }`    | Update a note            |
| DELETE | `/api/notes/:id`    | —                                 | Delete a note            |
| POST   | `/api/upload`       | `multipart/form-data` — `file`    | Upload image or video    |
| GET    | `/uploads/:filename`| —                                 | Serve uploaded file      |
| GET    | `/health`           | —                                 | Health check             |

---

## Production Build

```bash
# Frontend
cd frontend && npm run build   # outputs to frontend/dist/

# Backend
cd backend && npm run build    # outputs to backend/dist/
node backend/dist/index.js
```

---

## Project Structure

```
WriteNoise/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── RainCanvas.tsx       # Full-screen WebGL canvas
│   │   │   ├── WeatherPanel.tsx     # Floating control panel
│   │   │   ├── TextEditor.tsx       # Auto-saving contenteditable editor
│   │   │   ├── BackgroundLayer.tsx  # Image/video background + upload button
│   │   │   ├── NoteCard.tsx         # Note with evaporation delete animation
│   │   │   └── ui/slider.tsx        # Radix Slider (shadcn/ui style)
│   │   ├── hooks/
│   │   │   ├── useWebGL.ts          # WebGL init, render loop, texture upload
│   │   │   └── useWeather.ts        # Weather state management
│   │   ├── shaders/
│   │   │   ├── rain.vert.ts         # Vertex shader string
│   │   │   └── rain.frag.ts         # Fragment shader (full rain implementation)
│   │   ├── lib/
│   │   │   ├── api.ts               # Axios API client
│   │   │   └── utils.ts             # cn() helper
│   │   └── types/index.ts           # Shared TypeScript types
│   └── ...config files
├── backend/
│   ├── src/
│   │   ├── index.ts                 # Express server entry
│   │   ├── routes/notes.ts          # Notes + upload CRUD routes
│   │   ├── db/
│   │   │   ├── schema.ts            # Drizzle table definition
│   │   │   └── index.ts             # DB pool + drizzle instance
│   │   └── middleware/upload.ts     # Multer file upload config
│   └── drizzle.config.ts
└── README.md
```
