// All requests go through the local bridge server running on the host machine.
// Start it with: cd bridge && npm install && node server.js
const BRIDGE_BASE    = 'http://localhost:3333';
const PROXY_TAGS     = `${BRIDGE_BASE}/tags`;
const PROXY_GENERATE = `${BRIDGE_BASE}/generate`;

export const OLLAMA_MODEL = 'deepseek-r1:latest';

export class OllamaOfflineError extends Error {
  constructor() {
    super('Ollama Offline');
    this.name = 'OllamaOfflineError';
  }
}

export class OllamaGenerationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'OllamaGenerationError';
  }
}

async function ping(): Promise<boolean> {
  try {
    const res = await fetch(PROXY_TAGS, {
      signal: AbortSignal.timeout(3000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

async function generate(prompt: string): Promise<string> {
  const online = await ping();
  if (!online) throw new OllamaOfflineError();

  const res = await fetch(PROXY_GENERATE, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: OLLAMA_MODEL, prompt, stream: false }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => res.statusText);
    throw new OllamaGenerationError(`HTTP ${res.status}: ${text}`);
  }

  const data = await res.json();
  if (!data.response) throw new OllamaGenerationError('Empty response from Ollama');
  return data.response as string;
}

function extractJSON(text: string): unknown {
  // Strip <think>...</think> tags that deepseek-r1 produces
  const stripped = text.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
  // Strip markdown fences
  const fenced = stripped.match(/```(?:json)?\s*([\s\S]*?)```/);
  const raw = fenced ? fenced[1] : stripped;
  const start = raw.search(/[{[]/);
  const end = Math.max(raw.lastIndexOf('}'), raw.lastIndexOf(']'));
  if (start === -1 || end === -1) {
    throw new OllamaGenerationError(
      `Could not extract JSON from model response.\n\nRaw output:\n${text.slice(0, 400)}`,
    );
  }
  try {
    return JSON.parse(raw.slice(start, end + 1));
  } catch (e) {
    throw new OllamaGenerationError(
      `JSON parse failed: ${(e as Error).message}\n\nRaw output:\n${raw.slice(0, 400)}`,
    );
  }
}

// ── Series ────────────────────────────────────────────────────────────────────

export interface GeneratedSeries {
  title: string;
  synopsis: string;
  world_setting: string;
  genre: string;
  characters: Array<{
    name: string;
    role: 'protagonist' | 'antagonist' | 'supporting' | 'secondary';
    description: string;
    personality: string;
  }>;
}

export async function generateSeries(
  prompt: string,
  language: string,
  genre: string,
): Promise<GeneratedSeries> {
  const langInstruction =
    language === 'ar' ? 'Write ALL text values in Arabic.' :
    language === 'fr' ? 'Write ALL text values in French.' :
    'Write ALL text values in English.';

  const systemPrompt = `You are a professional TV series writer. ${langInstruction}

Given the story idea below, return ONLY a valid JSON object — no explanation, no markdown, no <think> tags.

Required JSON structure:
{
  "title": "series title",
  "synopsis": "2-3 sentence synopsis",
  "world_setting": "time and place",
  "genre": "${genre}",
  "characters": [
    {
      "name": "character full name",
      "role": "protagonist",
      "description": "brief background",
      "personality": "key personality traits"
    }
  ]
}

Rules:
- characters array must have 2–4 entries
- role must be one of: protagonist, antagonist, supporting, secondary
- output ONLY the JSON object, nothing else

Story idea: ${prompt}
Genre: ${genre}`;

  const raw = await generate(systemPrompt);
  const parsed = extractJSON(raw) as Partial<GeneratedSeries>;

  if (!parsed.title || !parsed.synopsis || !Array.isArray(parsed.characters)) {
    throw new OllamaGenerationError(
      `Model returned incomplete data. Missing: ${[
        !parsed.title && 'title',
        !parsed.synopsis && 'synopsis',
        !Array.isArray(parsed.characters) && 'characters',
      ].filter(Boolean).join(', ')}`,
    );
  }

  return {
    title: parsed.title,
    synopsis: parsed.synopsis,
    world_setting: parsed.world_setting ?? '',
    genre: parsed.genre ?? genre,
    characters: parsed.characters,
  };
}

// ── Episode ───────────────────────────────────────────────────────────────────

export interface GeneratedScene {
  scene_number: number;
  description: string;
  dialogue: string;
  image_prompt: string;
}

export interface GeneratedEpisode {
  title: string;
  script: string;
  scenes: GeneratedScene[];
}

export async function generateEpisode(params: {
  seriesTitle: string;
  synopsis: string;
  characters: Array<{ name: string; role: string }>;
  genre: string;
  language: string;
  worldSetting: string;
  episodeNumber: number;
}): Promise<GeneratedEpisode> {
  const { seriesTitle, synopsis, characters, genre, language, worldSetting, episodeNumber } = params;

  const langInstruction =
    language === 'ar' ? 'Write ALL dialogue and descriptions in Arabic. Write image_prompt fields in English.' :
    language === 'fr' ? 'Write ALL dialogue and descriptions in French. Write image_prompt fields in English.' :
    'Write ALL text in English.';

  const charList = characters.map(c => `${c.name} (${c.role})`).join(', ');

  const systemPrompt = `You are a TV scriptwriter. ${langInstruction}

Write episode ${episodeNumber} for the series "${seriesTitle}".
Genre: ${genre}. Setting: ${worldSetting}.
Synopsis: ${synopsis}
Characters: ${charList}

Return ONLY a valid JSON object — no explanation, no markdown, no <think> tags.

Required JSON structure:
{
  "title": "episode title",
  "script": "full episode script with scene headings and dialogue, plain text",
  "scenes": [
    {
      "scene_number": 1,
      "description": "what happens in this scene (1–2 sentences)",
      "dialogue": "key dialogue exchange between characters",
      "image_prompt": "detailed visual description for image generation (English, cinematic style)"
    },
    {
      "scene_number": 2,
      "description": "...",
      "dialogue": "...",
      "image_prompt": "..."
    },
    {
      "scene_number": 3,
      "description": "...",
      "dialogue": "...",
      "image_prompt": "..."
    }
  ]
}

Rules:
- scenes array must contain exactly 3 entries with scene_number 1, 2, 3
- script must be at least 200 characters
- output ONLY the JSON object, nothing else`;

  const raw = await generate(systemPrompt);
  const parsed = extractJSON(raw) as Partial<GeneratedEpisode>;

  if (!parsed.title || !parsed.script || !Array.isArray(parsed.scenes) || parsed.scenes.length === 0) {
    throw new OllamaGenerationError(
      `Model returned incomplete episode data. Missing: ${[
        !parsed.title && 'title',
        !parsed.script && 'script',
        (!Array.isArray(parsed.scenes) || parsed.scenes.length === 0) && 'scenes',
      ].filter(Boolean).join(', ')}`,
    );
  }

  return {
    title: parsed.title,
    script: parsed.script,
    scenes: parsed.scenes.slice(0, 3),
  };
}
