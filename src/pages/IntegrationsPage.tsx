import { useState } from 'react';
import { Image, Video, Cpu, ExternalLink, CheckCircle, Clock, Zap, Box, Monitor } from 'lucide-react';

type IntegrationStatus = 'planned' | 'beta' | 'ready';

interface Integration {
  id: string;
  name: string;
  description: string;
  descriptionEn: string;
  status: IntegrationStatus;
  url?: string;
  category: 'image' | 'video' | 'ai' | 'util';
  port?: string;
  icon: typeof Cpu;
  color: string;
  border: string;
  features: string[];
}

const INTEGRATIONS: Integration[] = [
  {
    id: 'ollama',
    name: 'Ollama',
    description: 'توليد النص والسيناريو محلياً بدون إنترنت',
    descriptionEn: 'Local LLM — story, script & prompt generation',
    status: 'ready',
    url: 'http://localhost:11434',
    port: '11434',
    category: 'ai',
    icon: Cpu,
    color: 'text-cyan-400',
    border: 'border-cyan-500/30',
    features: ['qwen2.5', 'llama3', 'mistral', 'توليد السيناريو', 'توليد المشاهد', 'image prompts'],
  },
  {
    id: 'comfyui',
    name: 'ComfyUI',
    description: 'توليد الصور بالذكاء الاصطناعي محلياً (Stable Diffusion)',
    descriptionEn: 'Local image generation via Stable Diffusion workflows',
    status: 'planned',
    url: 'http://localhost:8188',
    port: '8188',
    category: 'image',
    icon: Image,
    color: 'text-blue-400',
    border: 'border-blue-500/30',
    features: ['Stable Diffusion XL', 'ControlNet', 'LoRA support', 'workflow API', 'batch generation'],
  },
  {
    id: 'automatic1111',
    name: 'Automatic1111 / WebUI',
    description: 'واجهة ويب لـ Stable Diffusion — توليد صور المشاهد',
    descriptionEn: 'SD WebUI for scene image generation',
    status: 'planned',
    url: 'http://localhost:7860',
    port: '7860',
    category: 'image',
    icon: Image,
    color: 'text-blue-400',
    border: 'border-blue-500/30',
    features: ['txt2img', 'img2img', 'inpainting', 'upscaling', 'REST API'],
  },
  {
    id: 'deforum',
    name: 'Deforum / AnimateDiff',
    description: 'تحويل الصور إلى مقاطع فيديو قصيرة محلياً',
    descriptionEn: 'Local image-to-video and animation generation',
    status: 'planned',
    category: 'video',
    icon: Video,
    color: 'text-emerald-400',
    border: 'border-emerald-500/30',
    features: ['AnimateDiff', 'scene animation', 'frame interpolation', 'motion control'],
  },
  {
    id: 'svd',
    name: 'Stable Video Diffusion',
    description: 'توليد فيديو من صورة واحدة (SVD)',
    descriptionEn: 'Image-to-video via Stability AI SVD model',
    status: 'planned',
    category: 'video',
    icon: Video,
    color: 'text-emerald-400',
    border: 'border-emerald-500/30',
    features: ['img2vid', '4s clips', '25 frames', 'motion intensity control'],
  },
  {
    id: 'kokoro',
    name: 'Kokoro TTS',
    description: 'توليد الصوت والحوار محلياً',
    descriptionEn: 'Local text-to-speech for dialogue & narration',
    status: 'planned',
    category: 'util',
    icon: Monitor,
    color: 'text-amber-400',
    border: 'border-amber-500/30',
    features: ['Arabic TTS', 'English TTS', 'voice cloning', 'emotion control'],
  },
  {
    id: 'ffmpeg',
    name: 'FFmpeg (local)',
    description: 'تجميع المشاهد والصوت في فيديو نهائي',
    descriptionEn: 'Merge scenes, audio, and subtitles into final video',
    status: 'planned',
    category: 'util',
    icon: Box,
    color: 'text-gray-400',
    border: 'border-gray-600/30',
    features: ['scene concatenation', 'audio mixing', 'subtitle burn-in', 'MP4 export'],
  },
  {
    id: 'whisper',
    name: 'Whisper (local)',
    description: 'تحويل الصوت إلى نص ودقائق تلقائية',
    descriptionEn: 'Local speech-to-text transcription',
    status: 'planned',
    category: 'util',
    icon: Monitor,
    color: 'text-gray-400',
    border: 'border-gray-600/30',
    features: ['Arabic STT', 'subtitle generation', 'speaker diarization'],
  },
];

const STATUS_CONFIG: Record<IntegrationStatus, { label: string; labelEn: string; icon: typeof CheckCircle; color: string; bg: string }> = {
  ready: { label: 'جاهز', labelEn: 'Ready', icon: CheckCircle, color: 'text-green-400', bg: 'bg-green-900/30 border-green-700/40' },
  beta: { label: 'تجريبي', labelEn: 'Beta', icon: Zap, color: 'text-amber-400', bg: 'bg-amber-900/30 border-amber-700/40' },
  planned: { label: 'قادم', labelEn: 'Planned', icon: Clock, color: 'text-gray-500', bg: 'bg-gray-800/50 border-gray-700/40' },
};

const CATEGORY_LABELS: Record<string, string> = {
  ai: 'الذكاء الاصطناعي النصي',
  image: 'توليد الصور',
  video: 'توليد الفيديو',
  util: 'أدوات المعالجة',
};

export default function IntegrationsPage() {
  const [pingResults, setPingResults] = useState<Record<string, 'checking' | 'online' | 'offline'>>({});

  async function pingService(id: string, url: string) {
    setPingResults(prev => ({ ...prev, [id]: 'checking' }));
    // Use proxy for Ollama so the browser doesn't call localhost directly
    const fetchUrl = id === 'ollama' ? 'http://127.0.0.1:3333/tags' : url;
    try {
      const res = await fetch(fetchUrl, { signal: AbortSignal.timeout(2500) });
      setPingResults(prev => ({ ...prev, [id]: res.ok || res.status < 500 ? 'online' : 'offline' }));
    } catch {
      setPingResults(prev => ({ ...prev, [id]: 'offline' }));
    }
  }

  const categories = ['ai', 'image', 'video', 'util'] as const;

  return (
    <div className="flex-1 overflow-y-auto bg-gray-950 p-6">
      <div className="max-w-5xl mx-auto space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-white mb-1">التكاملات المحلية</h1>
          <p className="text-gray-400 text-sm">
            جميع الخدمات تعمل محلياً على جهازك — لا cloud، لا رسوم، لا بيانات ترسل للخارج.
          </p>
        </div>

        {/* Workflow diagram */}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
          <h2 className="text-white font-semibold mb-5 text-sm uppercase tracking-wide text-gray-500">سير العمل الكامل</h2>
          <div className="flex items-center gap-2 flex-wrap">
            {[
              { label: 'Ollama', sub: 'سيناريو + prompts', color: 'bg-cyan-900/40 border-cyan-700/40 text-cyan-300' },
              { label: '→', sub: '', color: 'text-gray-600' },
              { label: 'ComfyUI', sub: 'صور المشاهد', color: 'bg-blue-900/40 border-blue-700/40 text-blue-300' },
              { label: '→', sub: '', color: 'text-gray-600' },
              { label: 'SVD / Deforum', sub: 'فيديو', color: 'bg-emerald-900/40 border-emerald-700/40 text-emerald-300' },
              { label: '→', sub: '', color: 'text-gray-600' },
              { label: 'Kokoro TTS', sub: 'الصوت', color: 'bg-amber-900/40 border-amber-700/40 text-amber-300' },
              { label: '→', sub: '', color: 'text-gray-600' },
              { label: 'FFmpeg', sub: 'التجميع النهائي', color: 'bg-gray-800 border-gray-700 text-gray-300' },
            ].map((item, i) => (
              item.label === '→' ? (
                <span key={i} className="text-gray-600 text-lg font-light">{item.label}</span>
              ) : (
                <div key={i} className={`flex flex-col items-center px-4 py-2.5 rounded-xl border text-xs font-medium ${item.color}`}>
                  <span>{item.label}</span>
                  {item.sub && <span className="opacity-60 text-xs font-normal mt-0.5">{item.sub}</span>}
                </div>
              )
            ))}
          </div>
        </div>

        {/* Integration cards by category */}
        {categories.map(cat => {
          const items = INTEGRATIONS.filter(i => i.category === cat);
          return (
            <div key={cat}>
              <h2 className="text-white font-semibold mb-4 flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-500 inline-block" />
                {CATEGORY_LABELS[cat]}
              </h2>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {items.map(intg => {
                  const sc = STATUS_CONFIG[intg.status];
                  const StatusIcon = sc.icon;
                  const ping = pingResults[intg.id];
                  const IntgIcon = intg.icon;

                  return (
                    <div
                      key={intg.id}
                      className={`bg-gray-900 border rounded-2xl p-5 transition-all ${
                        intg.status === 'ready' ? intg.border : 'border-gray-800'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-xl bg-gray-800 border border-gray-700 flex items-center justify-center flex-shrink-0`}>
                            <IntgIcon className={`w-5 h-5 ${intg.color}`} />
                          </div>
                          <div>
                            <h3 className="text-white font-semibold text-sm">{intg.name}</h3>
                            <p className="text-gray-500 text-xs">{intg.descriptionEn}</p>
                          </div>
                        </div>
                        <span className={`text-xs px-2 py-1 rounded-full border flex items-center gap-1 flex-shrink-0 ${sc.bg} ${sc.color}`}>
                          <StatusIcon className="w-3 h-3" />
                          {sc.label}
                        </span>
                      </div>

                      <p className="text-gray-400 text-xs mb-3 leading-relaxed" dir="auto">{intg.description}</p>

                      {/* Features */}
                      <div className="flex flex-wrap gap-1.5 mb-4">
                        {intg.features.map(f => (
                          <span key={f} className="text-xs bg-gray-800 text-gray-400 px-2 py-0.5 rounded-full">{f}</span>
                        ))}
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-2">
                        {intg.url && (
                          <>
                            <button
                              onClick={() => pingService(intg.id, intg.url!)}
                              disabled={ping === 'checking'}
                              className="flex items-center gap-1.5 text-xs bg-gray-800 hover:bg-gray-700 text-gray-300 px-3 py-1.5 rounded-lg transition-all disabled:opacity-50"
                            >
                              {ping === 'checking' ? (
                                <div className="w-3 h-3 border border-gray-400 border-t-transparent rounded-full animate-spin" />
                              ) : (
                                <div className={`w-2 h-2 rounded-full ${ping === 'online' ? 'bg-green-400' : ping === 'offline' ? 'bg-red-400' : 'bg-gray-600'}`} />
                              )}
                              {ping === 'online' ? 'متصل' : ping === 'offline' ? 'غير متاح' : ping === 'checking' ? 'جاري الفحص...' : 'فحص الاتصال'}
                            </button>

                            <a
                              href={intg.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300 transition-colors"
                            >
                              <ExternalLink className="w-3 h-3" />
                              :{intg.port}
                            </a>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}

        {/* Setup guide */}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
          <h2 className="text-white font-semibold mb-4 text-sm">دليل التثبيت السريع</h2>
          <div className="space-y-3">
            {[
              { step: '1', label: 'Ollama (مطلوب الآن)', cmd: 'curl -fsSL https://ollama.com/install.sh | sh && ollama run qwen2.5' },
              { step: '2', label: 'ComfyUI (الصور)', cmd: 'git clone https://github.com/comfyanonymous/ComfyUI && cd ComfyUI && pip install -r requirements.txt && python main.py' },
              { step: '3', label: 'SVD / AnimateDiff', cmd: 'Install as ComfyUI custom nodes: ComfyUI-AnimateDiff-Evolved' },
              { step: '4', label: 'Kokoro TTS', cmd: 'pip install kokoro-onnx && python -m kokoro.server' },
            ].map(({ step, label, cmd }) => (
              <div key={step} className="bg-gray-950 border border-gray-800 rounded-xl p-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className="w-5 h-5 bg-blue-600/20 text-blue-400 border border-blue-500/30 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0">
                    {step}
                  </span>
                  <span className="text-white text-sm font-medium">{label}</span>
                </div>
                <div className="flex items-center gap-2">
                  <code className="flex-1 text-xs text-cyan-300 bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 font-mono leading-relaxed break-all">
                    {cmd}
                  </code>
                  <button
                    onClick={() => navigator.clipboard.writeText(cmd)}
                    className="text-gray-500 hover:text-gray-300 text-xs flex-shrink-0 px-2 py-1 bg-gray-800 rounded-lg transition-colors"
                  >
                    نسخ
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
