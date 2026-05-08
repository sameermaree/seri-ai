import { useEffect, useState } from 'react';
import { Film, Plus, Search, Trash2, Clapperboard } from 'lucide-react';
import { Series } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { localStore } from '../lib/mockStore';

type Props = {
  onOpenSeries: (id: string) => void;
  onNewSeries: () => void;
};

export default function SeriesListPage({ onOpenSeries, onNewSeries }: Props) {
  const { user } = useAuth();
  const [series, setSeries] = useState<Series[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    setSeries(localStore.getSeries(user.id));
    setLoading(false);
  }, [user]);

  function deleteSeries(id: string) {
    if (!confirm('هل أنت متأكد من حذف هذا المسلسل؟ لا يمكن التراجع عن هذه العملية.')) return;
    setDeleting(id);
    localStore.deleteSeries(id);
    setSeries(prev => prev.filter(s => s.id !== id));
    setDeleting(null);
  }

  const filtered = series.filter(s =>
    s.title.toLowerCase().includes(search.toLowerCase()) ||
    s.synopsis.toLowerCase().includes(search.toLowerCase())
  );

  const styleMap: Record<string, string> = {
    realistic: 'واقعي', anime: 'أنيمي', disney: 'ديزني', cartoon: 'كرتون', cinematic: 'سينمائي',
  };

  const statusColors: Record<string, string> = {
    draft: 'text-gray-400 bg-gray-800',
    active: 'text-blue-400 bg-blue-900/30',
    completed: 'text-green-400 bg-green-900/30',
  };

  return (
    <div className="flex-1 overflow-y-auto bg-gray-950 p-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-white">مسلسلاتي</h1>
            <p className="text-gray-400 text-sm mt-1">{series.length} مسلسل</p>
          </div>
          <button
            onClick={onNewSeries}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-xl text-sm font-medium transition-all"
          >
            <Plus className="w-4 h-4" /> مسلسل جديد
          </button>
        </div>

        {/* Search */}
        <div className="relative mb-6">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="ابحث عن مسلسل..."
            dir="auto"
            className="w-full bg-gray-900 border border-gray-800 rounded-xl pr-10 pl-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-gray-600 text-sm"
          />
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20">
            <Clapperboard className="w-16 h-16 text-gray-700 mx-auto mb-4" />
            <p className="text-gray-400 font-medium mb-2">{search ? 'لا توجد نتائج' : 'لا يوجد مسلسلات بعد'}</p>
            {!search && (
              <button onClick={onNewSeries} className="mt-4 bg-blue-600 hover:bg-blue-500 text-white px-6 py-2.5 rounded-xl text-sm font-medium transition-all">
                أنشئ أول مسلسل
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map(s => (
              <div
                key={s.id}
                className="bg-gray-900 border border-gray-800 hover:border-gray-700 rounded-2xl overflow-hidden transition-all duration-200 hover:shadow-xl hover:shadow-black/30 group"
              >
                <div
                  className="cursor-pointer"
                  onClick={() => onOpenSeries(s.id)}
                >
                  {s.cover_image ? (
                    <img src={s.cover_image} alt={s.title} className="w-full h-40 object-cover" />
                  ) : (
                    <div className="w-full h-40 bg-gradient-to-br from-blue-900/30 to-gray-800 flex items-center justify-center">
                      <Film className="w-12 h-12 text-blue-500/30" />
                    </div>
                  )}
                </div>
                <div className="p-4">
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <h3
                      className="text-white font-semibold text-sm cursor-pointer hover:text-blue-300 transition-colors line-clamp-1"
                      onClick={() => onOpenSeries(s.id)}
                    >
                      {s.title}
                    </h3>
                    <span className={`text-xs px-2 py-0.5 rounded-full flex-shrink-0 ${statusColors[s.status] || 'text-gray-400 bg-gray-800'}`}>
                      {s.status === 'draft' ? 'مسودة' : s.status === 'active' ? 'نشط' : 'مكتمل'}
                    </span>
                  </div>
                  <p className="text-gray-500 text-xs line-clamp-2 mb-3">{s.synopsis}</p>
                  <div className="flex items-center gap-2 text-xs text-gray-500">
                    <span className="bg-gray-800 px-2 py-0.5 rounded-full">{styleMap[s.style] || s.style}</span>
                    <span>{s.total_episodes} حلقة</span>
                    <button
                      onClick={() => deleteSeries(s.id)}
                      disabled={deleting === s.id}
                      className="ml-auto text-gray-600 hover:text-red-400 transition-colors disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
