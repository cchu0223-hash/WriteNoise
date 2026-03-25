export type WeatherType = 0 | 1; // 0=rain, 1=snow

export interface WeatherConfig {
  weatherType: WeatherType;
  rainIntensity: number; // 0-1
  fogAmount: number;     // 0-1
  refraction: number;    // 0-2
}

export interface Note {
  id: number;
  content: string;
  backgroundUrl: string | null;
  weatherConfig: WeatherConfig | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateNotePayload {
  content: string;
  backgroundType?: string;
  weatherConfig?: WeatherConfig;
}

export interface UpdateNotePayload {
  content?: string;
  backgroundUrl?: string | null;
  weatherConfig?: WeatherConfig;
}

export interface UploadResponse {
  url: string;
  filename: string;
  mimetype: string;
}

export interface ApiResponse<T> {
  data: T;
  error?: string;
}
