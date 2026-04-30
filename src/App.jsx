import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import ChatInterface from './components/ChatInterface';
import VoiceIO from './components/VoiceIO';
import SystemInfo from './components/SystemInfo';
import SettingsPanel from './components/SettingsPanel';
import LanguageSelector from './components/LanguageSelector';

function App() {
  const { t } = useTranslation();
  const [activeView, setActiveView] = useState('chat');
  const [showSettings, setShowSettings] = useState(false);
  const [isVoiceInputActive, setIsVoiceInputActive] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.altKey && e.key === 's') {
        setShowSettings(prev => !prev);
      }
      if (e.altKey && e.key === 'v') {
        setIsVoiceInputActive(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <div className="h-screen flex flex-col bg-slate-900">
      {/* Header */}
      <header className="glass-effect px-6 py-4 flex items-center justify-between border-b border-slate-700/50">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
            <span className="text-xl">🤖</span>
          </div>
          <div>
            <h1 className="text-xl font-semibold text-white">{t('app.title')}</h1>
            <p className="text-xs text-slate-400">{t('app.subtitle')}</p>
          </div>
        </div>

        <nav className="flex items-center gap-2">
          <button
            onClick={() => setActiveView('chat')}
            className={`px-4 py-2 rounded-lg transition-all ${
              activeView === 'chat'
                ? 'bg-blue-600 text-white'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            💬 {t('nav.chat')}
          </button>
          <button
            onClick={() => setActiveView('voice')}
            className={`px-4 py-2 rounded-lg transition-all ${
              activeView === 'voice'
                ? 'bg-purple-600 text-white'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            🎤 {t('nav.voice')}
          </button>
          <button
            onClick={() => setActiveView('info')}
            className={`px-4 py-2 rounded-lg transition-all ${
              activeView === 'info'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            📊 {t('nav.system')}
          </button>
        </nav>

        <div className="flex items-center gap-3">
          <LanguageSelector />
          <button
            onClick={() => setShowSettings(true)}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-all"
            title={t('settings.title')}
          >
            ⚙️
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex overflow-hidden">
        {/* Main Panel */}
        <div className="flex-1 p-4 overflow-hidden">
          {activeView === 'chat' && <ChatInterface />}
          {activeView === 'voice' && <VoiceIO onTextGenerated={(text) => {
            setActiveView('chat');
          }} />}
          {activeView === 'info' && <SystemInfo />}
        </div>
      </main>

      {/* Status Bar */}
      <footer className="glass-effect px-6 py-2 flex items-center justify-between border-t border-slate-700/50 text-xs text-slate-400">
        <div className="flex items-center gap-4">
          <span>{t('status.ready')}</span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            {t('status.connected')}
          </span>
        </div>
        <div className="flex items-center gap-4">
          <span>Alt+S {t('settings.title')}</span>
          <span>Alt+V {t('status.voice')}</span>
        </div>
      </footer>

      {/* Settings Modal */}
      {showSettings && (
        <SettingsPanel onClose={() => setShowSettings(false)} />
      )}
    </div>
  );
}

export default App;