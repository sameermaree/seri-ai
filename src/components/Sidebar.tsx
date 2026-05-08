import { Film, LayoutDashboard, Plus, Settings, Share2, LogOut, ChevronRight, Clapperboard, Plug } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export type Page = 'dashboard' | 'new-series' | 'series' | 'publish' | 'settings' | 'integrations';

type Props = {
  currentPage: Page;
  onNavigate: (page: Page) => void;
  collapsed: boolean;
  onToggle: () => void;
};

const navItems = [
  { id: 'dashboard' as Page, icon: LayoutDashboard, label: 'لوحة التحكم', labelEn: 'Dashboard' },
  { id: 'new-series' as Page, icon: Plus, label: 'مسلسل جديد', labelEn: 'New Series' },
  { id: 'series' as Page, icon: Clapperboard, label: 'مسلسلاتي', labelEn: 'My Series' },
  { id: 'integrations' as Page, icon: Plug, label: 'التكاملات', labelEn: 'Integrations' },
  { id: 'settings' as Page, icon: Settings, label: 'الإعدادات', labelEn: 'Settings' },
];

export default function Sidebar({ currentPage, onNavigate, collapsed, onToggle }: Props) {
  const { user, signOut } = useAuth();

  return (
    <div
      className={`${collapsed ? 'w-16' : 'w-64'} bg-gray-950 border-r border-gray-800/60 flex flex-col transition-all duration-300 ease-in-out h-screen sticky top-0`}
    >
      {/* Logo */}
      <div className="h-16 flex items-center px-4 border-b border-gray-800/60 gap-3">
        <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-cyan-400 rounded-lg flex items-center justify-center flex-shrink-0">
          <Film className="w-4 h-4 text-white" />
        </div>
        {!collapsed && (
          <div>
            <span className="text-white font-bold text-lg tracking-tight">
              Seri<span className="text-cyan-400">AI</span>
            </span>
            <span className="ml-2 text-xs text-gray-600">local</span>
          </div>
        )}
        <button
          onClick={onToggle}
          className="ml-auto text-gray-500 hover:text-gray-300 transition-colors"
        >
          <ChevronRight className={`w-4 h-4 transition-transform duration-300 ${collapsed ? '' : 'rotate-180'}`} />
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 py-4 px-2 space-y-1">
        {navItems.map(({ id, icon: Icon, label, labelEn }) => (
          <button
            key={id}
            onClick={() => onNavigate(id)}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150
              ${currentPage === id
                ? 'bg-blue-600/20 text-blue-400 border border-blue-500/20'
                : 'text-gray-400 hover:text-white hover:bg-gray-800/60'
              }`}
          >
            <Icon className="w-5 h-5 flex-shrink-0" />
            {!collapsed && (
              <div className="flex flex-col items-start">
                <span>{label}</span>
                <span className="text-xs opacity-50 font-normal">{labelEn}</span>
              </div>
            )}
            {!collapsed && currentPage === id && (
              <div className="ml-auto w-1.5 h-1.5 bg-blue-400 rounded-full" />
            )}
          </button>
        ))}
      </nav>

      {/* User */}
      <div className="p-3 border-t border-gray-800/60">
        <div className={`flex items-center gap-3 px-2 py-2 rounded-xl bg-gray-900/50 ${collapsed ? 'justify-center' : ''}`}>
          <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-cyan-400 rounded-full flex items-center justify-center flex-shrink-0 text-white text-xs font-bold">
            {(user?.email || 'G')[0].toUpperCase()}
          </div>
          {!collapsed && (
            <>
              <div className="flex-1 min-w-0">
                <p className="text-white text-xs font-medium truncate">
                  {user?.email?.split('@')[0] || 'ضيف'}
                </p>
                <p className="text-gray-500 text-xs truncate">local mode</p>
              </div>
              <button
                onClick={signOut}
                className="text-gray-500 hover:text-red-400 transition-colors"
                title="تسجيل الخروج"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
