import { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import LoginPage from './pages/LoginPage';
import Sidebar, { Page } from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import NewSeriesPage from './pages/NewSeriesPage';
import SeriesListPage from './pages/SeriesListPage';
import SeriesDetailPage from './pages/SeriesDetailPage';
import PublishPage from './pages/PublishPage';
import SettingsPage from './pages/SettingsPage';
import IntegrationsPage from './pages/IntegrationsPage';

function AppInner() {
  const { user, loading } = useAuth();
  const [page, setPage] = useState<Page>('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [activeSeries, setActiveSeries] = useState<string | null>(null);
  const [publishEpisodeId, setPublishEpisodeId] = useState<string | undefined>(undefined);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-gray-400 text-sm">جاري التحميل...</p>
        </div>
      </div>
    );
  }

  if (!user) return <LoginPage />;

  function navigate(p: Page) {
    setPage(p);
    setActiveSeries(null);
    if (p !== 'publish') setPublishEpisodeId(undefined);
  }

  function openSeries(id: string) {
    setActiveSeries(id);
    setPage('series');
  }

  function handlePublish(episodeId: string) {
    setPublishEpisodeId(episodeId);
    setPage('publish');
  }

  return (
    <div className="flex h-screen overflow-hidden bg-gray-950">
      <Sidebar
        currentPage={page}
        onNavigate={navigate}
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
      />
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {page === 'dashboard' && (
          <Dashboard onNavigate={navigate} onOpenSeries={openSeries} />
        )}
        {page === 'new-series' && (
          <NewSeriesPage onCreated={(id) => openSeries(id)} />
        )}
        {page === 'series' && activeSeries && (
          <SeriesDetailPage
            seriesId={activeSeries}
            onBack={() => { setActiveSeries(null); setPage('series'); }}
            onPublish={handlePublish}
          />
        )}
        {page === 'series' && !activeSeries && (
          <SeriesListPage
            onOpenSeries={openSeries}
            onNewSeries={() => navigate('new-series')}
          />
        )}
        {page === 'publish' && (
          <PublishPage initialEpisodeId={publishEpisodeId} />
        )}
        {page === 'integrations' && <IntegrationsPage />}
        {page === 'settings' && <SettingsPage />}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppInner />
    </AuthProvider>
  );
}
