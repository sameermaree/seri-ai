import { useState } from 'react';
import {
  Sparkles, Plus, Trash2, ArrowRight, ArrowLeft,
  Film, User, Globe, BookOpen, AlertTriangle, Cpu,
} from 'lucide-react';
import { Character } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { localStore } from '../lib/mockStore';
import { generateSeries, OLLAMA_MODEL, OllamaOfflineError } from '../lib/ollama';

type Props = { onCreated: (seriesId: string) => void };

const GENRES = [
  { id: 'drama', label: 'دراما', en: 'Drama' },
  { id: 'action', label: 'أكشن', en: 'Action' },
  { id: 'comedy', label: 'كوميدي', en: 'Comedy' },
  { id: 'thriller', label: 'إثارة', en: 'Thriller' },
  { id: 'scifi', label: 'خيال علمي', en: 'Sci-Fi' },
  { id: 'fantasy', label: 'فانتازيا', en: 'Fantasy' },
  { id: 'romance', label: 'رومانسي', en: 'Romance' },
  { id: 'horror', label: 'رعب', en: 'Horror' },
  { id: 'historical', label: 'تاريخي', en: 'Historical' },
  { id: 'adventure', label: 'مغامرات', en: 'Adventure' },
];

const STYLES = [
  { id: 'realistic', label: 'واقعي', en: 'Realistic', img: 'https://images.pexels.com/photos/7991579/pexels-photo-7991579.jpeg?w=200' },
  { id: 'cinematic', label: 'سينمائي', en: 'Cinematic', img: 'https://images.pexels.com/photos/8107207/pexels-photo-8107207.jpeg?w=200' },
  { id: 'anime', label: 'أنيمي', en: 'Anime', img: 'https://images.pexels.com/photos/5745455/pexels-photo-5745455.jpeg?w=200' },
  { id: 'disney', label: 'ديزني', en: 'Disney', img: 'https://images.pexels.com/photos/3651793/pexels-photo-3651793.jpeg?w=200' },
  { id: 'cartoon', label: 'كرتون', en: 'Cartoon', img: 'https://images.pexels.com/photos/5217882/pexels-photo-5217882.jpeg?w=200' },
];

const LANGUAGES = [
  { id: 'ar', label: 'العربية' },
  { id: 'en', label: 'English' },
  { id: 'fr', label: 'Français' },
];

export default function NewSeriesPage({ onCreated }: Props) {
  const { user } = useAuth();
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [generateError, setGenerateError] = useState<string | null>(null);
  const [isOffline, setIsOffline] = useState(false);

  const [title, setTitle] = useState('');
  const [genre, setGenre] = useState('drama');
  const [style, setStyle] = useState('realistic');
  const [language, setLanguage] = useState('ar');
  const [synopsis, setSynopsis] = useState('');
  const [worldSetting, setWorldSetting] = useState('');
  const [totalEpisodes, setTotalEpisodes] = useState(3);
  const [characters, setCharacters] = useState<Character[]>([
    { name: '', role: 'protagonist', description: '', personality: '' },
  ]);
  const [aiPrompt, setAiPrompt] = useState('');

  const addCharacter = () =>
    setCharacters(prev => [...prev, { name: '', role: 'supporting', description: '', personality: '' }]);

  const removeCharacter = (idx: number) =>
    setCharacters(prev => prev.filter((_, i) => i !== idx));

  const updateCharacter = (idx: number, field: keyof Character, value: string) =>
    setCharacters(prev => {
      const next = [...prev];
      next[idx] = { ...next[idx], [field]: value };
      return next;
    });

  async function handleGenerate() {
    if (!aiPrompt.trim()) return;
    setGenerating(true);
    setGenerateError(null);
    setIsOffline(false);

    try {
      const result = await generateSeries(aiPrompt, language, genre);
      setTitle(result.title);
      setSynopsis(result.synopsis);
      setWorldSetting(result.world_setting);
      setCharacters(result.characters as Character[]);
      setGenre(result.genre);
      setStep(2);
    } catch (e) {
      if (e instanceof OllamaOfflineError) {
        setIsOffline(true);
      } else {
        setGenerateError(e instanceof Error ? e.message : String(e));
      }
    } finally {
      setGenerating(false);
    }
  }

  function handleCreate() {
    if (!user || !title.trim()) return;
    setSaving(true);
    const created = localStore.createSeries({
      user_id: user.id,
      title,
      genre,
      style,
      language,
      synopsis,
      world_setting: worldSetting,
      total_episodes: totalEpisodes,
      characters: characters.filter(c => c.name.trim()),
      status: 'active',
    });
    setSaving(false);
    onCreated(created.id);
  }

  return (
    <div className="flex-1 overflow-y-auto bg-gray-950 p-6">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white mb-1">إنشاء مسلسل جديد</h1>
            <p className="text-gray-400 text-sm">توليد حقيقي بـ Ollama المحلي — بدون API خارجي</p>
          </div>
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl border border-gray-700 bg-gray-900 text-xs text-gray-400 flex-shrink-0">
            <Cpu className="w-3.5 h-3.5 text-cyan-400" />
            {OLLAMA_MODEL}
          </div>
        </div>

        {/* Steps */}
        <div className="flex items-center gap-2 mb-8">
          {[
            { n: 1, label: 'الفكرة والأسلوب' },
            { n: 2, label: 'القصة والشخصيات' },
            { n: 3, label: 'الإعدادات' },
          ].map(({ n, label }) => (
            <div key={n} className="flex items-center gap-2 flex-1">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all ${
                step === n ? 'bg-blue-600 text-white' :
                step > n  ? 'bg-green-600 text-white' :
                'bg-gray-800 text-gray-500'
              }`}>{step > n ? '✓' : n}</div>
              <span className={`text-xs hidden sm:block ${step === n ? 'text-white' : 'text-gray-500'}`}>{label}</span>
              {n < 3 && <div className={`flex-1 h-px ${step > n ? 'bg-green-600' : 'bg-gray-800'}`} />}
            </div>
          ))}
        </div>

        {/* ── Step 1 ── */}
        {step === 1 && (
          <div className="space-y-6">
            {/* AI prompt card */}
            <div className="bg-gray-900 border border-blue-500/20 rounded-2xl p-6">
              <div className="flex items-center gap-2 mb-3">
                <Sparkles className="w-5 h-5 text-blue-400" />
                <h2 className="text-white font-semibold">توليد بـ Ollama</h2>
                <span className="text-xs bg-cyan-900/40 text-cyan-300 border border-cyan-500/30 px-2 py-0.5 rounded-full">
                  {OLLAMA_MODEL}
                </span>
              </div>
              <p className="text-gray-400 text-sm mb-4">
                يتصل بـ{' '}
                <code className="text-cyan-400 bg-gray-800 px-1.5 py-0.5 rounded text-xs">
                  localhost:11434
                </code>{' '}
                — لا يحتاج إنترنت أو مفاتيح API.
              </p>
              <textarea
                value={aiPrompt}
                onChange={e => setAiPrompt(e.target.value)}
                placeholder="اكتب فكرة مسلسلك هنا — كلما كانت أكثر تفصيلاً كان الناتج أفضل..."
                rows={5}
                dir="auto"
                className="w-full bg-gray-800/50 border border-gray-700 rounded-xl p-3 text-white text-sm placeholder-gray-600 focus:outline-none focus:border-blue-500 resize-none"
              />

              {/* Offline error */}
              {isOffline && (
                <div className="flex items-center gap-3 bg-red-950 border border-red-700 rounded-xl p-4 mt-3">
                  <div className="w-3 h-3 rounded-full bg-red-500 flex-shrink-0" />
                  <div>
                    <p className="text-red-300 font-semibold text-sm">Ollama Offline</p>
                    <p className="text-red-400/80 text-xs mt-0.5">
                      تأكد أن Ollama يعمل على المنفذ 11434، ثم نفّذ:
                      <br />
                      <code className="font-mono">ollama run {OLLAMA_MODEL}</code>
                    </p>
                  </div>
                </div>
              )}

              {/* Generation error */}
              {generateError && !isOffline && (
                <div className="flex items-start gap-3 bg-red-950/60 border border-red-800/60 rounded-xl p-4 mt-3">
                  <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-red-300 font-semibold text-sm mb-1">خطأ في التوليد</p>
                    <pre className="text-red-400/80 text-xs whitespace-pre-wrap leading-relaxed font-mono">
                      {generateError}
                    </pre>
                  </div>
                </div>
              )}

              <button
                onClick={handleGenerate}
                disabled={generating || !aiPrompt.trim()}
                className="mt-3 flex items-center gap-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white px-5 py-2.5 rounded-xl text-sm font-medium transition-all"
              >
                {generating ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    جاري التوليد بـ {OLLAMA_MODEL}...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    توليد بـ {OLLAMA_MODEL}
                  </>
                )}
              </button>
            </div>

            {/* Visual style */}
            <div>
              <h2 className="text-white font-semibold mb-3 flex items-center gap-2">
                <Film className="w-5 h-5 text-gray-400" />
                أسلوب الفيديو
              </h2>
              <div className="grid grid-cols-5 gap-3">
                {STYLES.map(s => (
                  <button
                    key={s.id}
                    onClick={() => setStyle(s.id)}
                    className={`rounded-xl overflow-hidden border-2 transition-all ${
                      style === s.id
                        ? 'border-blue-500 shadow-lg shadow-blue-500/20'
                        : 'border-gray-700 hover:border-gray-600'
                    }`}
                  >
                    <img src={s.img} alt={s.label} className="w-full h-20 object-cover" />
                    <div className="bg-gray-900 py-1.5 text-center">
                      <p className="text-white text-xs font-medium">{s.label}</p>
                      <p className="text-gray-500 text-xs">{s.en}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Genre */}
            <div>
              <h2 className="text-white font-semibold mb-3">النوع</h2>
              <div className="flex flex-wrap gap-2">
                {GENRES.map(g => (
                  <button
                    key={g.id}
                    onClick={() => setGenre(g.id)}
                    className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                      genre === g.id
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-800 text-gray-400 hover:bg-gray-700 hover:text-white'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Language */}
            <div>
              <h2 className="text-white font-semibold mb-3">
                <Globe className="w-5 h-5 inline ml-2 text-gray-400" />
                لغة المسلسل
              </h2>
              <div className="flex gap-3">
                {LANGUAGES.map(l => (
                  <button
                    key={l.id}
                    onClick={() => setLanguage(l.id)}
                    className={`px-5 py-2 rounded-xl text-sm font-medium transition-all ${
                      language === l.id
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                    }`}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-end">
              <button
                onClick={() => setStep(2)}
                className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white px-6 py-2.5 rounded-xl text-sm font-medium transition-all"
              >
                التالي <ArrowLeft className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* ── Step 2 ── */}
        {step === 2 && (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">عنوان المسلسل *</label>
              <input
                value={title}
                onChange={e => setTitle(e.target.value)}
                dir="auto"
                className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-blue-500 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                <BookOpen className="w-4 h-4 inline ml-1" />
                ملخص القصة
              </label>
              <textarea
                value={synopsis}
                onChange={e => setSynopsis(e.target.value)}
                rows={4}
                dir="auto"
                className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-blue-500 text-sm resize-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">بيئة العالم / الزمان والمكان</label>
              <input
                value={worldSetting}
                onChange={e => setWorldSetting(e.target.value)}
                dir="auto"
                className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-blue-500 text-sm"
              />
            </div>

            {/* Characters */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-white font-semibold flex items-center gap-2">
                  <User className="w-5 h-5 text-gray-400" />
                  الشخصيات
                </h2>
                <button
                  onClick={addCharacter}
                  className="flex items-center gap-1 text-blue-400 hover:text-blue-300 text-sm transition-colors"
                >
                  <Plus className="w-4 h-4" /> إضافة
                </button>
              </div>
              <div className="space-y-4">
                {characters.map((char, idx) => (
                  <div key={idx} className="bg-gray-900 border border-gray-800 rounded-xl p-4">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-gray-400 text-xs">شخصية #{idx + 1}</span>
                      {characters.length > 1 && (
                        <button onClick={() => removeCharacter(idx)} className="text-red-500 hover:text-red-400">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-3 mb-3">
                      <input
                        value={char.name}
                        onChange={e => updateCharacter(idx, 'name', e.target.value)}
                        placeholder="الاسم"
                        dir="auto"
                        className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white placeholder-gray-600 focus:outline-none focus:border-blue-500 text-sm"
                      />
                      <select
                        value={char.role}
                        onChange={e => updateCharacter(idx, 'role', e.target.value)}
                        className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500 text-sm"
                      >
                        <option value="protagonist">البطل الرئيسي</option>
                        <option value="antagonist">الشرير</option>
                        <option value="supporting">دور مساند</option>
                        <option value="secondary">دور ثانوي</option>
                      </select>
                    </div>
                    <input
                      value={char.description}
                      onChange={e => updateCharacter(idx, 'description', e.target.value)}
                      placeholder="وصف مختصر"
                      dir="auto"
                      className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white placeholder-gray-600 focus:outline-none focus:border-blue-500 text-sm mb-2"
                    />
                    <input
                      value={char.personality}
                      onChange={e => updateCharacter(idx, 'personality', e.target.value)}
                      placeholder="سمات الشخصية"
                      dir="auto"
                      className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white placeholder-gray-600 focus:outline-none focus:border-blue-500 text-sm"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-between">
              <button
                onClick={() => setStep(1)}
                className="flex items-center gap-2 text-gray-400 hover:text-white px-4 py-2.5 rounded-xl text-sm transition-all"
              >
                <ArrowRight className="w-4 h-4" /> السابق
              </button>
              <button
                onClick={() => setStep(3)}
                disabled={!title.trim()}
                className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white px-6 py-2.5 rounded-xl text-sm font-medium transition-all"
              >
                التالي <ArrowLeft className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* ── Step 3 ── */}
        {step === 3 && (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-3">عدد الحلقات</label>
              <div className="flex gap-3 flex-wrap">
                {[3, 6, 10, 12, 16, 20].map(n => (
                  <button
                    key={n}
                    onClick={() => setTotalEpisodes(n)}
                    className={`w-16 h-12 rounded-xl text-sm font-bold transition-all ${
                      totalEpisodes === n
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                    }`}
                  >
                    {n}
                  </button>
                ))}
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={totalEpisodes}
                    onChange={e => setTotalEpisodes(Math.max(1, Math.min(50, parseInt(e.target.value) || 1)))}
                    className="w-20 h-12 bg-gray-800 border border-gray-700 rounded-xl text-center text-white focus:outline-none focus:border-blue-500 text-sm"
                    min={1}
                    max={50}
                  />
                  <span className="text-gray-400 text-sm">حلقة</span>
                </div>
              </div>
            </div>

            <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
              <h3 className="text-white font-semibold mb-4">ملخص</h3>
              <div className="space-y-2.5 text-sm">
                {[
                  ['العنوان', title || '—'],
                  ['النوع', GENRES.find(g => g.id === genre)?.label ?? genre],
                  ['الأسلوب', STYLES.find(s => s.id === style)?.label ?? style],
                  ['اللغة', LANGUAGES.find(l => l.id === language)?.label ?? language],
                  ['الحلقات', `${totalEpisodes} حلقة`],
                  ['الشخصيات', `${characters.filter(c => c.name).length} شخصية`],
                  ['التخزين', 'localStorage — محلي'],
                  ['نموذج AI', OLLAMA_MODEL],
                ].map(([label, value]) => (
                  <div key={label} className="flex justify-between">
                    <span className="text-gray-400">{label}</span>
                    <span className="text-white font-medium">{value}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-between">
              <button
                onClick={() => setStep(2)}
                className="flex items-center gap-2 text-gray-400 hover:text-white px-4 py-2.5 rounded-xl text-sm transition-all"
              >
                <ArrowRight className="w-4 h-4" /> السابق
              </button>
              <button
                onClick={handleCreate}
                disabled={saving || !title.trim()}
                className="flex items-center gap-2 bg-green-600 hover:bg-green-500 disabled:opacity-50 text-white px-6 py-2.5 rounded-xl text-sm font-medium transition-all"
              >
                {saving ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    جاري الحفظ...
                  </>
                ) : (
                  <>
                    <Film className="w-4 h-4" />
                    إنشاء وحفظ
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
