import { useState } from 'react';
import { Cpu, Info, Trash2, CheckCircle, AlertTriangle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { OLLAMA_MODEL } from '../lib/ollama';
import { localStore } from '../lib/mockStore';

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

export default function SettingsPage() {
  const { user } = useAuth();
  const [ollamaState, setOllamaState] = useState<OllamaState>('unchecked');
  const [checking, setChecking]       = useState(false);
  const [cleared, setCleared]         = useState(false);

  async function testOllama() {
    setChecking(true);
    setOllamaState(await pingOllama());
    setChecking(false);
  }

  function clearData() {
    if (!confirm('سيتم حذف جميع المسلسلات والحلقات المحفوظة محلياً. هل أنت متأكد؟')) return;
    localStore.clear();
    setCleared(true);
    setTimeout(() => setCleared(false), 2500);
  }

  return (
    <div className="flex-1 overflow-y-auto bg-gray-950 p-6">
      <div className="max-w-2xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white">الإعدادات</h1>
          <p className="text-gray-400 text-sm mt-1">إعدادات المنصة المحلية</p>
        </div>

        {/* Ollama */}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
          <h2 className="text-white font-semibold flex items-center gap-2 mb-5">
            <Cpu className="w-5 h-5 text-cyan-400" />
            Ollama — نموذج اللغة المحلي
          </h2>

          {/* Active model */}
          <div className="flex items-center gap-3 mb-5 p-3 bg-cyan-950/40 border border-cyan-700/30 rounded-xl">
            <Cpu className="w-4 h-4 text-cyan-400 flex-shrink-0" />
            <div className="flex-1">
              <p className="text-white text-sm font-medium">{OLLAMA_MODEL}</p>
              <p className="text-gray-500 text-xs">النموذج النشط</p>
            </div>
          </div>

          {/* Connection status */}
          <div className="flex items-center gap-3 mb-5 p-3 bg-gray-950 border border-gray-800 rounded-xl">
            <div className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${
              ollamaState === 'online'  ? 'bg-green-400' :
              ollamaState === 'offline' ? 'bg-red-500'   : 'bg-gray-600'
            }`} />
            <div className="flex-1">
              <p className="text-white text-sm">
                {ollamaState === 'online'  ? 'Ollama متصل ويعمل'   :
                 ollamaState === 'offline' ? 'Ollama Offline'       :
                 'لم يتم الفحص بعد'}
              </p>
              <p className="text-gray-500 text-xs">localhost:11434</p>
            </div>
            <button
              onClick={testOllama}
              disabled={checking}
              className="text-xs bg-gray-800 hover:bg-gray-700 text-gray-300 px-3 py-1.5 rounded-lg transition-all disabled:opacity-50 flex-shrink-0"
            >
              {checking ? (
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-3 border border-gray-400 border-t-transparent rounded-full animate-spin" />
                  جاري الفحص...
                </span>
              ) : 'فحص الاتصال'}
            </button>
          </div>

          {ollamaState === 'offline' && (
            <div className="flex items-start gap-2 bg-red-950 border border-red-700 rounded-xl p-4 mb-4">
              <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-red-300 text-sm font-medium mb-1">Ollama Offline</p>
                <p className="text-red-400/80 text-xs mb-2">نفّذ الأمر التالي لتشغيل Ollama:</p>
                <code className="block text-red-300 text-xs font-mono bg-red-950/60 border border-red-800/50 rounded-lg px-3 py-2">
                  ollama run {OLLAMA_MODEL}
                </code>
              </div>
            </div>
          )}

          <div className="bg-gray-950 border border-gray-800 rounded-xl p-4">
            <p className="text-gray-500 text-xs mb-3">أمر التثبيت السريع</p>
            <div className="space-y-2">
              {[
                'curl -fsSL https://ollama.com/install.sh | sh',
                `ollama pull ${OLLAMA_MODEL}`,
                `ollama run ${OLLAMA_MODEL}`,
              ].map(cmd => (
                <div key={cmd} className="flex items-center gap-2">
                  <code className="flex-1 text-xs text-cyan-300 font-mono bg-gray-900 border border-gray-700 rounded-lg px-3 py-1.5 overflow-x-auto">
                    {cmd}
                  </code>
                  <button
                    onClick={() => navigator.clipboard.writeText(cmd)}
                    className="text-gray-500 hover:text-gray-300 text-xs px-2 py-1.5 bg-gray-800 rounded-lg transition-colors flex-shrink-0"
                  >
                    نسخ
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Session */}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
          <h2 className="text-white font-semibold mb-4">الجلسة الحالية</h2>
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-cyan-400 rounded-full flex items-center justify-center text-white font-bold text-lg">
              {(user?.email ?? 'G')[0].toUpperCase()}
            </div>
            <div>
              <p className="text-white font-medium">{user?.email?.split('@')[0] ?? 'ضيف'}</p>
              <p className="text-gray-400 text-sm">{user?.email}</p>
              <p className="text-gray-600 text-xs mt-0.5">وضع محلي — بدون مصادقة</p>
            </div>
          </div>
        </div>

        {/* Data management */}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
          <h2 className="text-white font-semibold flex items-center gap-2 mb-4">
            <Trash2 className="w-5 h-5 text-gray-400" />
            إدارة البيانات المحلية
          </h2>
          <p className="text-gray-400 text-sm mb-4">
            جميع المسلسلات والحلقات محفوظة في{' '}
            <code className="text-cyan-400 text-xs bg-gray-800 px-1.5 py-0.5 rounded">localStorage</code>
            {' '}في متصفحك.
          </p>
          <button
            onClick={clearData}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
              cleared
                ? 'bg-green-600 text-white'
                : 'bg-red-900/30 border border-red-700/40 text-red-400 hover:bg-red-900/50'
            }`}
          >
            {cleared
              ? <><CheckCircle className="w-4 h-4" /> تم الحذف</>
              : <><Trash2 className="w-4 h-4" /> حذف جميع البيانات</>
            }
          </button>
        </div>

        {/* About */}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
          <h2 className="text-white font-semibold flex items-center gap-2 mb-4">
            <Info className="w-5 h-5 text-gray-400" />
            حول المنصة
          </h2>
          <div className="space-y-2 text-sm text-gray-400">
            <p><span className="text-gray-300">الإصدار:</span> 2.0.0 — Local AI Workflow</p>
            <p><span className="text-gray-300">نموذج الذكاء الاصطناعي:</span> {OLLAMA_MODEL}</p>
            <p><span className="text-gray-300">الصور (قريباً):</span> ComfyUI / Automatic1111</p>
            <p><span className="text-gray-300">الفيديو (قريباً):</span> SVD / AnimateDiff</p>
            <p><span className="text-gray-300">التخزين:</span> localStorage — محلي بالكامل</p>
          </div>
        </div>
      </div>
    </div>
  );
}
