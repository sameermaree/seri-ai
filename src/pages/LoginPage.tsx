import { Film, Sparkles, Play, Zap } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { signInAsGuest } = useAuth();

  return (
    <div className="min-h-screen bg-gray-950 flex flex-col items-center justify-center relative overflow-hidden">
      {/* Background blobs */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-48 -left-48 w-96 h-96 bg-blue-600/20 rounded-full blur-3xl" />
        <div className="absolute -bottom-48 -right-48 w-96 h-96 bg-cyan-500/15 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] bg-blue-900/10 rounded-full blur-3xl" />
      </div>
      <div
        className="absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.15) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.15) 1px, transparent 1px)',
          backgroundSize: '60px 60px',
        }}
      />

      <div className="relative z-10 w-full max-w-md px-6">
        {/* Logo */}
        <div className="flex flex-col items-center mb-10">
          <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-cyan-400 rounded-2xl flex items-center justify-center shadow-xl shadow-blue-500/30 mb-4">
            <Film className="w-9 h-9 text-white" />
          </div>
          <h1 className="text-4xl font-bold text-white tracking-tight">
            Seri<span className="text-cyan-400">AI</span>
          </h1>
          <p className="text-gray-400 mt-2 text-sm text-center">
            منصة توليد المسلسلات بالذكاء الاصطناعي
          </p>
        </div>

        {/* Feature pills */}
        <div className="flex justify-center gap-2 flex-wrap mb-10">
          {[
            { icon: Sparkles, text: 'سيناريو AI' },
            { icon: Play, text: 'فيديو حقيقي' },
            { icon: Film, text: 'ديزني / أنيمي' },
          ].map(({ icon: Icon, text }) => (
            <span
              key={text}
              className="flex items-center gap-1.5 text-xs text-gray-400 bg-gray-800/60 border border-gray-700/60 px-3 py-1.5 rounded-full"
            >
              <Icon className="w-3.5 h-3.5 text-cyan-400" />
              {text}
            </span>
          ))}
        </div>

        {/* Card */}
        <div className="bg-gray-900/90 border border-gray-800 rounded-2xl p-8 shadow-2xl backdrop-blur-sm">
          <h2 className="text-xl font-semibold text-white text-center mb-1">وضع الاختبار</h2>
          <p className="text-gray-500 text-sm text-center mb-7">
            ادخل كضيف لاختبار المنصة بدون تسجيل دخول
          </p>

          <button
            type="button"
            onClick={signInAsGuest}
            className="w-full flex items-center justify-center gap-3 bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-semibold py-3.5 px-4 rounded-xl transition-all duration-200 shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40 active:scale-[0.98]"
          >
            <Zap className="w-5 h-5" />
            الدخول كضيف — ابدأ الاختبار
          </button>

          <div className="mt-5 p-3.5 bg-gray-800/50 border border-gray-700/50 rounded-xl">
            <p className="text-gray-500 text-xs text-center leading-relaxed">
              المصادقة عبر Google / Apple معطّلة مؤقتاً.
              سيتم تفعيلها بعد اكتمال الاختبار.
            </p>
          </div>
        </div>

        <p className="text-gray-700 text-xs text-center mt-6">
          SerialAI © 2026 — Test Mode
        </p>
      </div>
    </div>
  );
}
