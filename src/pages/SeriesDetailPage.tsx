import { useEffect, useState } from 'react';
import {
  ArrowRight, Film, Sparkles, Play, Clock, CheckCircle,
  XCircle, Download, Share2, RefreshCw, Clapperboard,
  AlertTriangle, Cpu, Image,
} from 'lucide-react';
import { Series, Episode } from '../lib/supabase';
import { localStore } from '../lib/mockStore';
import { generateEpisode, OLLAMA_MODEL, OllamaOfflineError, GeneratedScene } from '../lib/ollama';

type Props = {
  seriesId: string;
  onBack: () => void;
  onPublish: (episodeId: string) => void;
};

const STATUS_CFG: Record<string, { label: string; icon: typeof Clock; color: string }> = {
  pending:    { label: 'في الانتظار', icon: Clock,        color: 'text-gray-400'  },
  generating: { label: 'جاري التوليد', icon: RefreshCw,   color: 'text-blue-400'  },
  done:       { label: 'مكتمل',        icon: CheckCircle, color: 'text-green-400' },
  failed:     { label: 'فشل',           icon: XCircle,     color: 'text-red-400'   },
};

export default function SeriesDetailPage({ seriesId, onBack, onPublish }: Props) {
  const [series, setSeries]           = useState<Series | null>(null);
  const [episodes, setEpisodes]       = useState<Episode[]>([]);
  const [loading, setLoading]         = useState(true);
  const [generating, setGenerating]   = useState<string | null>(null); // `ep-N`
  const [generatingAll, setGeneratingAll] = useState(false);
  const [selectedEp, setSelectedEp]   = useState<Episode | null>(null);
  const [scenes, setScenes]           = useState<GeneratedScene[]>([]);
  const [activeTab, setActiveTab]     = useState<'script' | 'scenes'>('script');
  const [epError, setEpError]         = useState<string | null>(null);
  const [isOffline, setIsOffline]     = useState(false);

  useEffect(() => {
    setSeries(localStore.getSeriesById(seriesId));
    setEpisodes(localStore.getEpisodes(seriesId));
    setLoading(false);
  }, [seriesId]);

  function refreshEpisodes() {
    setEpisodes(localStore.getEpisodes(seriesId));
  }

  async function generateEp(episodeNumber: number) {
    if (!series) return;
    const key = `ep-${episodeNumber}`;
    setGenerating(key);
    setEpError(null);
    setIsOffline(false);

    try {
      const result = await generateEpisode({
        seriesTitle: series.title,
        synopsis: series.synopsis,
        characters: series.characters,
        genre: series.genre,
        language: series.language,
        worldSetting: series.world_setting,
        episodeNumber,
      });

      localStore.saveScenes(seriesId, episodeNumber, result.scenes);
      localStore.upsertEpisode({
        series_id: seriesId,
        episode_number: episodeNumber,
        title: result.title,
        script: result.script,
        status: 'done',
        duration_minutes: 25,
      });

      refreshEpisodes();
      const updated = localStore.getEpisodes(seriesId).find(e => e.episode_number === episodeNumber);
      if (updated) {
        setSelectedEp(updated);
        setScenes(result.scenes);
        setActiveTab('script');
      }
    } catch (e) {
      if (e instanceof OllamaOfflineError) {
        setIsOffline(true);
      } else {
        setEpError(e instanceof Error ? e.message : String(e));
      }
    } finally {
      setGenerating(null);
    }
  }

  async function generateAll() {
    if (!series) return;
    setGeneratingAll(true);
    setEpError(null);
    setIsOffline(false);

    for (let i = 1; i <= series.total_episodes; i++) {
      const existing = localStore.getEpisodes(seriesId).find(e => e.episode_number === i);
      if (!existing || existing.status !== 'done') {
        await generateEp(i);
        if (isOffline) break; // stop immediately if Ollama went offline
      }
    }

    setGeneratingAll(false);
  }

  function selectEpisode(ep: Episode) {
    setSelectedEp(ep);
    setScenes(localStore.loadScenes(seriesId, ep.episode_number) as GeneratedScene[]);
    setActiveTab('script');
    setEpError(null);
    setIsOffline(false);
  }

  const allSlots = Array.from({ length: series?.total_episodes ?? 0 }, (_, i) => ({
    number: i + 1,
    episode: episodes.find(e => e.episode_number === i + 1),
  }));

  const doneCount = episodes.filter(e => e.status === 'done').length;

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-950">
        <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!series) return null;

  return (
    <div className="flex-1 flex overflow-hidden bg-gray-950">
      {/* ── Left: episode grid ── */}
      <div className="flex-1 overflow-y-auto p-6">
        {/* Header */}
        <div className="flex items-center gap-3 mb-4">
          <button onClick={onBack} className="text-gray-400 hover:text-white transition-colors">
            <ArrowRight className="w-5 h-5" />
          </button>
          <div className="flex-1 min-w-0">
            <h1 className="text-xl font-bold text-white truncate">{series.title}</h1>
            <p className="text-gray-400 text-sm">{series.total_episodes} حلقة · {series.genre} · {series.style}</p>
          </div>
          <div className="flex items-center gap-2 text-xs text-gray-500 bg-gray-900 border border-gray-800 px-3 py-1.5 rounded-xl flex-shrink-0">
            <Cpu className="w-3.5 h-3.5 text-cyan-400" />
            {OLLAMA_MODEL}
          </div>
          <button
            onClick={generateAll}
            disabled={generatingAll || !!generating}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white px-4 py-2 rounded-xl text-sm font-medium transition-all flex-shrink-0"
          >
            {generatingAll
              ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> جاري التوليد...</>
              : <><Sparkles className="w-4 h-4" /> توليد الكل</>
            }
          </button>
        </div>

        {/* Ollama offline */}
        {isOffline && (
          <div className="flex items-center gap-3 bg-red-950 border border-red-700 rounded-xl p-4 mb-4">
            <div className="w-3 h-3 rounded-full bg-red-500 flex-shrink-0" />
            <div>
              <p className="text-red-300 font-semibold text-sm">Ollama Offline</p>
              <p className="text-red-400/80 text-xs mt-0.5">
                شغّل: <code className="font-mono">ollama run {OLLAMA_MODEL}</code>
              </p>
            </div>
          </div>
        )}

        {/* Generation error */}
        {epError && !isOffline && (
          <div className="flex items-start gap-3 bg-red-950/60 border border-red-800/60 rounded-xl p-4 mb-4">
            <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-red-300 font-semibold text-sm mb-1">خطأ في التوليد</p>
              <pre className="text-red-400/80 text-xs whitespace-pre-wrap font-mono leading-relaxed">
                {epError}
              </pre>
            </div>
          </div>
        )}

        {/* Progress */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 mb-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">تقدم المسلسل</span>
            <span className="text-white text-sm font-medium">{doneCount} / {series.total_episodes}</span>
          </div>
          <div className="w-full bg-gray-800 rounded-full h-2">
            <div
              className="bg-gradient-to-r from-blue-500 to-cyan-400 h-2 rounded-full transition-all duration-500"
              style={{ width: `${series.total_episodes > 0 ? (doneCount / series.total_episodes) * 100 : 0}%` }}
            />
          </div>
        </div>

        {/* Episodes grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {allSlots.map(({ number, episode }) => {
            const cfg = STATUS_CFG[episode?.status ?? 'pending'];
            const StatusIcon = cfg.icon;
            const isGenThis = generating === `ep-${number}`;

            return (
              <div
                key={number}
                className={`bg-gray-900 border rounded-xl overflow-hidden cursor-pointer transition-all duration-200 hover:border-gray-600 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-black/30 ${
                  selectedEp?.episode_number === number && episode
                    ? 'border-blue-500'
                    : 'border-gray-800'
                }`}
                onClick={() => episode && selectEpisode(episode)}
              >
                <div className="relative w-full h-28 bg-gradient-to-br from-gray-800 to-gray-900 flex items-center justify-center">
                  {isGenThis
                    ? <div className="w-8 h-8 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />
                    : <Clapperboard className="w-8 h-8 text-gray-700" />
                  }
                  <div className="absolute top-2 left-2">
                    <span className="bg-black/60 text-white text-xs px-2 py-0.5 rounded-full">
                      الحلقة {number}
                    </span>
                  </div>
                </div>
                <div className="p-3">
                  <p className="text-white text-sm font-medium line-clamp-1 mb-1">
                    {episode?.title ?? `الحلقة ${number}`}
                  </p>
                  <div className="flex items-center justify-between">
                    <span className={`text-xs flex items-center gap-1 ${cfg.color}`}>
                      <StatusIcon className={`w-3 h-3 ${isGenThis ? 'animate-spin' : ''}`} />
                      {isGenThis ? 'جاري التوليد...' : cfg.label}
                    </span>
                    {(!episode || episode.status !== 'done') && (
                      <button
                        onClick={ev => { ev.stopPropagation(); generateEp(number); }}
                        disabled={!!generating || generatingAll}
                        className="text-blue-400 hover:text-blue-300 text-xs flex items-center gap-1 disabled:opacity-50"
                      >
                        <Sparkles className="w-3 h-3" />
                        {episode ? 'إعادة' : 'توليد'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Right: episode detail panel ── */}
      {selectedEp && (
        <div className="w-[420px] border-l border-gray-800 bg-gray-900/50 flex flex-col overflow-hidden">
          {/* Panel header */}
          <div className="sticky top-0 bg-gray-900/95 border-b border-gray-800 px-5 py-4 flex items-center justify-between backdrop-blur-sm flex-shrink-0">
            <div className="min-w-0">
              <p className="text-gray-400 text-xs">الحلقة {selectedEp.episode_number}</p>
              <h3 className="text-white font-semibold text-sm truncate">{selectedEp.title}</h3>
            </div>
            <button onClick={() => setSelectedEp(null)} className="text-gray-500 hover:text-white text-xl leading-none ml-3 flex-shrink-0">×</button>
          </div>

          {/* Tabs */}
          <div className="flex border-b border-gray-800 flex-shrink-0">
            {(['script', 'scenes'] as const).map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`flex-1 py-2.5 text-xs font-medium transition-colors ${
                  activeTab === tab
                    ? 'text-white border-b-2 border-blue-500'
                    : 'text-gray-500 hover:text-gray-300'
                }`}
              >
                {tab === 'script' ? 'السيناريو' : `المشاهد (${scenes.length})`}
              </button>
            ))}
          </div>

          {/* Scrollable content */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {/* Script */}
            {activeTab === 'script' && (
              <>
                {selectedEp.script ? (
                  <div
                    className="bg-gray-950 border border-gray-800 rounded-xl p-4 text-gray-300 text-sm leading-relaxed whitespace-pre-wrap"
                    dir="auto"
                  >
                    {selectedEp.script}
                  </div>
                ) : (
                  <p className="text-gray-600 text-sm text-center py-8">لا يوجد سيناريو — اضغط توليد.</p>
                )}
                <div className="flex gap-2">
                  <button
                    onClick={() => onPublish(selectedEp.id)}
                    className="flex-1 flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 text-white py-2.5 rounded-xl text-sm transition-all"
                  >
                    <Share2 className="w-4 h-4" /> نشر
                  </button>
                  <button
                    onClick={() => {
                      const blob = new Blob([selectedEp.script ?? ''], { type: 'text/plain' });
                      const a = document.createElement('a');
                      a.href = URL.createObjectURL(blob);
                      a.download = `${selectedEp.title ?? 'episode'}.txt`;
                      a.click();
                    }}
                    className="flex items-center justify-center gap-2 bg-gray-800 hover:bg-gray-700 text-white px-4 py-2.5 rounded-xl text-sm transition-all"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                </div>
              </>
            )}

            {/* Scenes */}
            {activeTab === 'scenes' && (
              scenes.length === 0 ? (
                <p className="text-gray-600 text-sm text-center py-8">
                  ولّد الحلقة أولاً للحصول على تفاصيل المشاهد.
                </p>
              ) : (
                <div className="space-y-4">
                  {scenes.map(scene => (
                    <div key={scene.scene_number} className="bg-gray-950 border border-gray-800 rounded-xl p-4 space-y-3">
                      <div className="flex items-start gap-2">
                        <span className="w-6 h-6 bg-blue-600/20 text-blue-400 border border-blue-500/30 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">
                          {scene.scene_number}
                        </span>
                        <p className="text-white text-sm">{scene.description}</p>
                      </div>

                      {scene.dialogue && (
                        <div className="bg-gray-900 rounded-lg p-3 border-r-2 border-cyan-500/50">
                          <p className="text-gray-500 text-xs mb-1">الحوار</p>
                          <p className="text-gray-300 text-xs leading-relaxed" dir="auto">{scene.dialogue}</p>
                        </div>
                      )}

                      {scene.image_prompt && (
                        <div className="bg-gray-900 rounded-lg p-3">
                          <div className="flex items-center gap-1.5 mb-1.5">
                            <Image className="w-3.5 h-3.5 text-gray-500" />
                            <p className="text-gray-500 text-xs">Image Prompt</p>
                          </div>
                          <p className="text-gray-400 text-xs leading-relaxed font-mono">{scene.image_prompt}</p>
                          <button
                            onClick={() => navigator.clipboard.writeText(scene.image_prompt)}
                            className="mt-2 text-xs text-blue-400 hover:text-blue-300 transition-colors"
                          >
                            نسخ
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )
            )}
          </div>

          {/* Video placeholder */}
          {selectedEp.status === 'done' && (
            <div className="p-5 border-t border-gray-800 flex-shrink-0">
              <div className="bg-gray-950 border border-dashed border-gray-700 rounded-xl p-4 text-center">
                <Play className="w-6 h-6 text-gray-600 mx-auto mb-2" />
                <p className="text-gray-500 text-xs font-medium mb-1">توليد الفيديو</p>
                <p className="text-gray-700 text-xs">قادم — ComfyUI / SVD</p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
