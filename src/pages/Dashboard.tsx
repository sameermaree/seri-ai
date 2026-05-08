import { useEffect, useState } from 'react';
import { Film, Play, Clock, TrendingUp, Plus, ArrowRight, Clapperboard, Cpu } from 'lucide-react';
import { Series, Episode } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { localStore } from '../lib/mockStore';
import { OLLAMA_MODEL, OllamaOfflineError } from '../lib/ollama';

type Props = {
  onNavigate: (page: 'dashboard' | 'new-series' | 'series' | 'publish' | 'settings' | 'integrations') => void;
  onOpenSeries: (seriesId: string) => void;
};

type OllamaState = 'unchecked' | 'online' | 'offline';

async function pingOllama(): Promise<OllamaState> {
  try {
    const res = await fetch('http://127.0.0.1:3333/tags', {
      signal: AbortSignal.timeout(3000),
    });
    return res.ok ? 'online' : 'offline';
  } catch {
    return 'offline';
  }
}

export default function Dashboard({ onNavigate, onOpenSeries }: Props) {
  const { user } = useAuth();
  const [series, setSeries] = useState<Series[]>([]);
  const [recentEpisodes, setRecentEpisodes] = useState<(Episode & { series_title?: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const [ollamaState, setOllamaState] = useState<OllamaState>('unchecked');

  useEffect(() => {
    if (!user) return;
    setSeries(localStore.getSeries(user.id));
    setRecentEpisodes(localStore.getRecentEpisodes(user.id));
    setLoading(false);
    pingOllama().then(setOllamaState);
  }, [user]);

  const stats = [
    { label: 'إجمالي المسلسلات', labelEn: 'Total Series',   value: series.length,                                           icon: Film,       color: 'text-blue-400',  bg: 'bg-blue-500/10 border-blue-500/20'  },
    { label: 'الحلقات المنجزة',  labelEn: 'Done Episodes',   value: recentEpisodes.filter(e => e.status === 'done').length,  icon: Play,       color: 'text-green-400', bg: 'bg-green-500/10 border-green-500/20' },
    { label: 'قيد الإنشاء',      labelEn: 'In Progress',     value: series.filter(s => s.status === 'active').length,        icon: Clock,      color: 'text-amber-400', bg: 'bg-amber-500/10 border-amber-500/20' },
    { label: 'تم النشر',         labelEn: 'Published',        value: 0,                                                       icon: TrendingUp, color: 'text-cyan-400',  bg: 'bg-cyan-500/10 border-cyan-500/20'   },
  ];

  const styleMap: Record<string, string> = {
    realistic: 'واقعي', anime: 'أنيمي', disney: 'ديزني', cartoon: 'كرتون', cinematic: 'سينمائي',
  };

  const statusMap: Record<string, { label: string; color: string }> = {
    draft:     { label: 'مسودة',  color: 'text-gray-400 bg-gray-800'    },
    active:    { label: 'نشط',    color: 'text-blue-400 bg-blue-900/40'  },
    completed: { label: 'مكتمل', color: 'text-green-400 bg-green-900/40' },
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto bg-gray-950 p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">
            مرحباً، {user?.email?.split('@')[0] ?? 'صديق'}
          </h1>
          <p className="text-gray-400 text-sm mt-1">منصة توليد المسلسلات — محلي بالكامل</p>
        </div>
        <div className="flex items-center gap-3">
          {/* Ollama status pill */}
          <button
            onClick={() => onNavigate('integrations')}
            className="flex items-center gap-2 px-3 py-2 bg-gray-900 border border-gray-800 rounded-xl text-xs transition-all hover:border-gray-700"
          >
            <Cpu className="w-3.5 h-3.5 text-cyan-400" />
            <span className="text-gray-400">{OLLAMA_MODEL}</span>
            <div className={`w-2 h-2 rounded-full ${
              ollamaState === 'online'  ? 'bg-green-400' :
              ollamaState === 'offline' ? 'bg-red-500'   : 'bg-gray-600'
            }`} />
          </button>
          <button
            onClick={() => onNavigate('new-series')}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-xl text-sm font-medium transition-all hover:shadow-lg hover:shadow-blue-500/20"
          >
            <Plus className="w-4 h-4" />
            مسلسل جديد
          </button>
        </div>
      </div>

      {/* Ollama offline banner */}
      {ollamaState === 'offline' && (
        <div
          className="flex items-center justify-between bg-red-950 border border-red-700 rounded-xl px-4 py-3 cursor-pointer hover:bg-red-950/80 transition-colors"
          onClick={() => onNavigate('integrations')}
        >
          <div className="flex items-center gap-3">
            <div className="w-2.5 h-2.5 rounded-full bg-red-500 flex-shrink-0" />
            <div>
              <p className="text-red-300 font-semibold text-sm">Ollama Offline</p>
              <p className="text-red-400/70 text-xs mt-0.5">
                شغّل: <code className="font-mono">ollama run {OLLAMA_MODEL}</code>
              </p>
            </div>
          </div>
          <span className="text-red-400 text-xs flex-shrink-0">التكاملات</span>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map(({ label, labelEn, value, icon: Icon, color, bg }) => (
          <div key={label} className={`bg-gray-900 border ${bg} rounded-2xl p-4`}>
            <div className="flex items-center justify-between mb-3">
              <Icon className={`w-5 h-5 ${color}`} />
              <span className={`text-2xl font-bold ${color}`}>{value}</span>
            </div>
            <p className="text-white text-sm font-medium">{label}</p>
            <p className="text-gray-500 text-xs">{labelEn}</p>
          </div>
        ))}
      </div>

      {/* Recent series */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-white">مسلسلاتي الأخيرة</h2>
          <button
            onClick={() => onNavigate('series')}
            className="text-blue-400 hover:text-blue-300 text-sm flex items-center gap-1 transition-colors"
          >
            عرض الكل <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {series.length === 0 ? (
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-12 text-center">
            <Clapperboard className="w-12 h-12 text-gray-600 mx-auto mb-4" />
            <p className="text-gray-400 font-medium mb-2">لا يوجد مسلسلات بعد</p>
            <p className="text-gray-600 text-sm mb-6">أنشئ مسلسلك الأول — سيتم توليده بـ Ollama محلياً</p>
            <button
              onClick={() => onNavigate('new-series')}
              className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white px-6 py-2.5 rounded-xl text-sm font-medium transition-all"
            >
              <Plus className="w-4 h-4" />
              أنشئ مسلسلاً الآن
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {series.slice(0, 6).map(s => (
              <button
                key={s.id}
                onClick={() => onOpenSeries(s.id)}
                className="bg-gray-900 border border-gray-800 hover:border-gray-700 rounded-2xl overflow-hidden text-left transition-all duration-200 hover:shadow-xl hover:shadow-black/40 hover:-translate-y-0.5 group"
              >
                <div className="w-full h-36 bg-gradient-to-br from-blue-900/30 to-gray-800 flex items-center justify-center">
                  <Film className="w-10 h-10 text-blue-500/40" />
                </div>
                <div className="p-4">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <h3 className="text-white font-semibold text-sm leading-tight group-hover:text-blue-300 transition-colors line-clamp-1">
                      {s.title}
                    </h3>
                    <span className={`text-xs px-2 py-0.5 rounded-full flex-shrink-0 ${statusMap[s.status]?.color ?? 'text-gray-400 bg-gray-800'}`}>
                      {statusMap[s.status]?.label ?? s.status}
                    </span>
                  </div>
                  <p className="text-gray-500 text-xs line-clamp-2 mb-3">{s.synopsis}</p>
                  <div className="flex items-center gap-3 text-xs text-gray-500">
                    <span className="bg-gray-800 px-2 py-0.5 rounded-full">{styleMap[s.style] ?? s.style}</span>
                    <span>{s.total_episodes} حلقة</span>
                    <span className="mr-auto text-gray-600">{s.language === 'ar' ? 'عربي' : s.language}</span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
