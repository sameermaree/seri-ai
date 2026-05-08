import { useEffect, useState } from 'react';
import { Youtube, Instagram, Share2, CheckCircle, ExternalLink, Link, Unlink, Clock, AlertCircle } from 'lucide-react';
import { supabase, SocialConnection, PublishHistory, Episode } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

type Props = {
  initialEpisodeId?: string;
};

const PLATFORMS = [
  {
    id: 'youtube',
    label: 'YouTube',
    icon: Youtube,
    color: 'text-red-400',
    bg: 'bg-red-900/20 border-red-800/40',
    activeBg: 'bg-red-600',
    description: 'انشر مباشرة على قناتك',
  },
  {
    id: 'instagram',
    label: 'Instagram',
    icon: Instagram,
    color: 'text-pink-400',
    bg: 'bg-pink-900/20 border-pink-800/40',
    activeBg: 'bg-pink-600',
    description: 'انشر على ريلز الإنستغرام',
  },
  {
    id: 'tiktok',
    label: 'TikTok',
    icon: Share2,
    color: 'text-cyan-400',
    bg: 'bg-cyan-900/20 border-cyan-800/40',
    activeBg: 'bg-cyan-600',
    description: 'انشر على تيك توك',
  },
  {
    id: 'facebook',
    label: 'Facebook',
    icon: Share2,
    color: 'text-blue-400',
    bg: 'bg-blue-900/20 border-blue-800/40',
    activeBg: 'bg-blue-600',
    description: 'انشر على صفحتك',
  },
];

export default function PublishPage({ initialEpisodeId }: Props) {
  const { user } = useAuth();
  const [connections, setConnections] = useState<SocialConnection[]>([]);
  const [history, setHistory] = useState<PublishHistory[]>([]);
  const [readyEpisodes, setReadyEpisodes] = useState<(Episode & { series_title?: string })[]>([]);
  const [selectedEp, setSelectedEp] = useState<string>(initialEpisodeId || '');
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([]);
  const [publishTitle, setPublishTitle] = useState('');
  const [publishDesc, setPublishDesc] = useState('');
  const [publishing, setPublishing] = useState(false);
  const [publishSuccess, setPublishSuccess] = useState(false);

  useEffect(() => {
    loadData();
  }, [user]);

  useEffect(() => {
    if (initialEpisodeId) setSelectedEp(initialEpisodeId);
  }, [initialEpisodeId]);

  async function loadData() {
    if (!user) return;
    const [{ data: conns }, { data: hist }, { data: eps }] = await Promise.all([
      supabase.from('social_connections').select('*').eq('user_id', user.id),
      supabase.from('publish_history').select('*').eq('user_id', user.id).order('published_at', { ascending: false }).limit(20),
      supabase.from('episodes').select('*, series!inner(title, user_id)').eq('series.user_id', user.id).eq('status', 'done').not('video_url', 'is', null),
    ]);
    setConnections(conns || []);
    setHistory(hist || []);
    const mapped = (eps || []).map((e: Episode & { series?: { title: string } }) => ({
      ...e,
      series_title: e.series?.title,
    }));
    setReadyEpisodes(mapped);
  }

  async function connectPlatform(platform: string) {
    if (!user) return;
    const accountName = prompt(`أدخل اسم حسابك على ${platform}:`);
    if (!accountName) return;

    const { data } = await supabase
      .from('social_connections')
      .upsert({ user_id: user.id, platform, account_name: accountName, account_id: accountName })
      .select()
      .maybeSingle();

    if (data) {
      setConnections(prev => {
        const filtered = prev.filter(c => c.platform !== platform);
        return [...filtered, data];
      });
    }
  }

  async function disconnectPlatform(connectionId: string) {
    await supabase.from('social_connections').delete().eq('id', connectionId);
    setConnections(prev => prev.filter(c => c.id !== connectionId));
  }

  async function publishEpisode() {
    if (!user || !selectedEp || selectedPlatforms.length === 0) return;
    setPublishing(true);

    for (const platform of selectedPlatforms) {
      await supabase.from('publish_history').insert({
        episode_id: selectedEp,
        user_id: user.id,
        platform,
        title: publishTitle,
        description: publishDesc,
        status: 'published',
        post_url: '#',
      });
    }

    setPublishSuccess(true);
    setPublishing(false);
    await loadData();

    setTimeout(() => setPublishSuccess(false), 3000);
  }

  const togglePlatform = (id: string) => {
    const conn = connections.find(c => c.platform === id);
    if (!conn) {
      connectPlatform(id);
      return;
    }
    setSelectedPlatforms(prev =>
      prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id]
    );
  };

  return (
    <div className="flex-1 overflow-y-auto bg-gray-950 p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white">نشر الحلقات</h1>
          <p className="text-gray-400 text-sm mt-1">انشر حلقاتك على منصات التواصل الاجتماعي مباشرة</p>
        </div>

        {/* Platform connections */}
        <div>
          <h2 className="text-lg font-semibold text-white mb-4">ربط الحسابات</h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {PLATFORMS.map(({ id, label, icon: Icon, color, bg }) => {
              const conn = connections.find(c => c.platform === id);
              return (
                <div key={id} className={`bg-gray-900 border ${bg} rounded-xl p-4`}>
                  <div className="flex items-center justify-between mb-3">
                    <Icon className={`w-6 h-6 ${color}`} />
                    {conn ? (
                      <span className="text-green-400 text-xs flex items-center gap-1">
                        <CheckCircle className="w-3 h-3" /> مربوط
                      </span>
                    ) : (
                      <span className="text-gray-600 text-xs">غير مربوط</span>
                    )}
                  </div>
                  <p className="text-white text-sm font-medium mb-1">{label}</p>
                  {conn && <p className="text-gray-500 text-xs mb-3 truncate">{conn.account_name}</p>}
                  {conn ? (
                    <button
                      onClick={() => disconnectPlatform(conn.id)}
                      className="w-full flex items-center justify-center gap-1 text-red-400 hover:text-red-300 text-xs py-1.5 rounded-lg border border-red-900/40 hover:bg-red-900/20 transition-all"
                    >
                      <Unlink className="w-3 h-3" /> إلغاء الربط
                    </button>
                  ) : (
                    <button
                      onClick={() => connectPlatform(id)}
                      className="w-full flex items-center justify-center gap-1 text-blue-400 hover:text-blue-300 text-xs py-1.5 rounded-lg border border-blue-900/40 hover:bg-blue-900/20 transition-all"
                    >
                      <Link className="w-3 h-3" /> ربط الحساب
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Publish form */}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
          <h2 className="text-lg font-semibold text-white mb-5">نشر حلقة</h2>

          {/* Episode selector */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-300 mb-2">اختر الحلقة</label>
            {readyEpisodes.length === 0 ? (
              <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-4 text-center">
                <AlertCircle className="w-6 h-6 text-gray-500 mx-auto mb-2" />
                <p className="text-gray-400 text-sm">لا توجد حلقات جاهزة للنشر</p>
                <p className="text-gray-600 text-xs">يجب توليد الفيديو أولاً</p>
              </div>
            ) : (
              <select
                value={selectedEp}
                onChange={e => setSelectedEp(e.target.value)}
                className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500 text-sm"
              >
                <option value="">اختر حلقة...</option>
                {readyEpisodes.map(ep => (
                  <option key={ep.id} value={ep.id}>
                    {ep.series_title} — الحلقة {ep.episode_number}: {ep.title}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Title */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-300 mb-2">عنوان المنشور</label>
            <input
              value={publishTitle}
              onChange={e => setPublishTitle(e.target.value)}
              placeholder="عنوان الفيديو على المنصات..."
              dir="auto"
              className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-blue-500 text-sm"
            />
          </div>

          {/* Description */}
          <div className="mb-5">
            <label className="block text-sm font-medium text-gray-300 mb-2">الوصف</label>
            <textarea
              value={publishDesc}
              onChange={e => setPublishDesc(e.target.value)}
              placeholder="وصف الفيديو، هاشتاقات..."
              dir="auto"
              rows={3}
              className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-blue-500 text-sm resize-none"
            />
          </div>

          {/* Platform selection */}
          <div className="mb-5">
            <label className="block text-sm font-medium text-gray-300 mb-2">المنصات</label>
            <div className="flex gap-2 flex-wrap">
              {PLATFORMS.map(({ id, label, icon: Icon, color }) => {
                const conn = connections.find(c => c.platform === id);
                const selected = selectedPlatforms.includes(id);
                return (
                  <button
                    key={id}
                    onClick={() => conn && togglePlatform(id)}
                    disabled={!conn}
                    className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                      selected
                        ? 'bg-blue-600 text-white'
                        : conn
                          ? 'bg-gray-800 text-gray-400 hover:bg-gray-700 hover:text-white'
                          : 'bg-gray-800/40 text-gray-600 cursor-not-allowed'
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${selected ? 'text-white' : color}`} />
                    {label}
                    {!conn && <span className="text-xs opacity-50">(غير مربوط)</span>}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            onClick={publishEpisode}
            disabled={publishing || !selectedEp || selectedPlatforms.length === 0}
            className={`w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-medium transition-all ${
              publishSuccess
                ? 'bg-green-600 text-white'
                : 'bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white'
            }`}
          >
            {publishSuccess ? (
              <><CheckCircle className="w-4 h-4" /> تم النشر بنجاح!</>
            ) : publishing ? (
              <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> جاري النشر...</>
            ) : (
              <><Share2 className="w-4 h-4" /> نشر على {selectedPlatforms.length || 0} منصة</>
            )}
          </button>
        </div>

        {/* History */}
        {history.length > 0 && (
          <div>
            <h2 className="text-lg font-semibold text-white mb-4">سجل النشر</h2>
            <div className="space-y-2">
              {history.map(h => {
                const platform = PLATFORMS.find(p => p.id === h.platform);
                const PlatIcon = platform?.icon || Share2;
                return (
                  <div key={h.id} className="bg-gray-900 border border-gray-800 rounded-xl px-4 py-3 flex items-center gap-3">
                    <PlatIcon className={`w-4 h-4 flex-shrink-0 ${platform?.color || 'text-gray-400'}`} />
                    <div className="flex-1 min-w-0">
                      <p className="text-white text-sm truncate">{h.title || 'بدون عنوان'}</p>
                      <p className="text-gray-500 text-xs">{platform?.label} · {new Date(h.published_at).toLocaleDateString('ar-EG')}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs px-2 py-0.5 rounded-full ${h.status === 'published' ? 'text-green-400 bg-green-900/30' : 'text-amber-400 bg-amber-900/30'}`}>
                        {h.status === 'published' ? 'منشور' : h.status}
                      </span>
                      {h.post_url && h.post_url !== '#' && (
                        <a href={h.post_url} target="_blank" rel="noopener noreferrer" className="text-gray-500 hover:text-blue-400 transition-colors">
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="bg-gray-900/60 border border-amber-800/30 rounded-xl p-4">
          <div className="flex gap-3">
            <Clock className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-amber-400 text-sm font-medium mb-1">ملاحظة حول النشر</p>
              <p className="text-gray-400 text-xs leading-relaxed">
                للنشر المباشر على يوتيوب وإنستغرام وتيك توك وفيسبوك، ستحتاج إلى ربط حسابات API رسمية عبر OAuth.
                حالياً يتم تسجيل النشر في السجل. للنشر الفعلي تلقائياً، اتصل بفريق التطوير لإعداد OAuth لكل منصة.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
