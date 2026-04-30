import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';

const SettingsPanel = ({ onClose }) => {
  const { t, i18n } = useTranslation();
  const [activeTab, setActiveTab] = useState('provider');
  const [apiKey, setApiKey] = useState('');
  const [selectedProvider, setSelectedProvider] = useState('web-scraping'); // 'web-scraping', 'ollama', 'openai'
  const [ollamaUrl, setOllamaUrl] = useState('http://localhost:11434');
  const [theme, setTheme] = useState('dark');
  const [autoLaunch, setAutoLaunch] = useState(false);
  const [minimizeToTray, setMinimizeToTray] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [autoDetectLanguage, setAutoDetectLanguage] = useState(true);
  const [webScrapingEnabled, setWebScrapingEnabled] = useState(true);
  const [saveStatus, setSaveStatus] = useState('');
  const [ollamaStatus, setOllamaStatus] = useState('checking');

  useEffect(() => {
    loadSettings();
    checkOllamaStatus();
  }, []);

  const checkOllamaStatus = async () => {
    try {
      const response = await fetch('http://localhost:11434/api/tags');
      setOllamaStatus(response.ok ? 'connected' : 'not-found');
    } catch {
      setOllamaStatus('offline');
    }
  };

  const loadSettings = async () => {
    try {
      if (window.electronAPI) {
        const settings = await window.electronAPI.getSetting();
        if (settings) {
          setApiKey(settings.apiKey || '');
          setSelectedProvider(settings.provider || 'web-scraping');
          setOllamaUrl(settings.ollamaUrl || 'http://localhost:11434');
          setTheme(settings.theme || 'dark');
          setAutoLaunch(settings.autoLaunch || false);
          setMinimizeToTray(settings.minimizeToTray || false);
          setVoiceEnabled(settings.voiceEnabled !== false);
          setAutoDetectLanguage(settings.autoDetectLanguage !== false);
          setWebScrapingEnabled(settings.webScrapingEnabled !== false);
        }
      }
    } catch (error) {
      console.error('Failed to load settings:', error);
    }
  };

  const saveSettings = async () => {
    try {
      if (window.electronAPI) {
        await window.electronAPI.setSetting('provider', selectedProvider);
        await window.electronAPI.setSetting('apiKey', apiKey);
        await window.electronAPI.setSetting('ollamaUrl', ollamaUrl);
        await window.electronAPI.setSetting('theme', theme);
        await window.electronAPI.setSetting('autoLaunch', autoLaunch);
        await window.electronAPI.setSetting('minimizeToTray', minimizeToTray);
        await window.electronAPI.setSetting('voiceEnabled', voiceEnabled);
        await window.electronAPI.setSetting('autoDetectLanguage', autoDetectLanguage);
        await window.electronAPI.setSetting('webScrapingEnabled', webScrapingEnabled);
        setSaveStatus('✅ Settings saved!');
        setTimeout(() => setSaveStatus(''), 3000);
      }
    } catch (error) {
      console.error('Failed to save settings:', error);
      setSaveStatus('❌ Failed to save');
    }
  };

  const tabs = [
    { id: 'provider', label: '🤖 AI Engine', icon: '🤖' },
    { id: 'storage', label: '💾 Storage', icon: '💾' },
    { id: 'voice', label: '🎤 Voice', icon: '🎤' },
    { id: 'appearance', label: '🎨 Appearance', icon: '🎨' },
    { id: 'general', label: '⚙️ General', icon: '⚙️' },
    { id: 'about', label: 'ℹ️ About', icon: 'ℹ️' }
  ];

  const getOllamaStatusBadge = () => {
    switch (ollamaStatus) {
      case 'connected':
        return <span className="px-2 py-1 bg-green-600/20 text-green-400 rounded text-xs">🟢 Connected</span>;
      case 'not-found':
        return <span className="px-2 py-1 bg-yellow-600/20 text-yellow-400 rounded text-xs">🟡 Not Running</span>;
      case 'checking':
        return <span className="px-2 py-1 bg-slate-600/20 text-slate-400 rounded text-xs">⏳ Checking...</span>;
      default:
        return <span className="px-2 py-1 bg-red-600/20 text-red-400 rounded text-xs">🔴 Offline</span>;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="w-full max-w-3xl max-h-[90vh] bg-slate-900 rounded-2xl shadow-2xl overflow-hidden flex">
        {/* Sidebar */}
        <div className="w-64 bg-slate-800/50 p-4 border-r border-slate-700/50">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-white">{t('settings.title')}</h2>
            <button
              onClick={onClose}
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-700 transition-all"
            >
              ✕
            </button>
          </div>
          <nav className="space-y-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                  activeTab === tab.id
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
                }`}
              >
                <span>{tab.icon}</span>
                <span>{tab.label}</span>
              </button>
            ))}
          </nav>
        </div>

        {/* Content */}
        <div className="flex-1 p-6 overflow-y-auto">
          {activeTab === 'provider' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-white mb-4">{t('settings.aiProvider')}</h3>
                <div className="space-y-3">
                  {/* Web Scraping + Smart AI (Default) */}
                  <button
                    onClick={() => setSelectedProvider('web-scraping')}
                    className={`w-full flex items-center gap-4 p-4 rounded-xl transition-all ${
                      selectedProvider === 'web-scraping'
                        ? 'bg-purple-600/20 border-2 border-purple-500'
                        : 'bg-slate-800/50 border-2 border-transparent hover:border-slate-600'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-lg bg-purple-600/30 flex items-center justify-center">
                      <span className="text-xl">🌐</span>
                    </div>
                    <div className="text-left flex-1">
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-white">Web Search + Smart AI</p>
                        <span className="px-2 py-0.5 bg-purple-600/30 text-purple-300 rounded text-xs">Recommended</span>
                      </div>
                      <p className="text-sm text-slate-400">Real-time web scraping + intelligent responses</p>
                    </div>
                    {selectedProvider === 'web-scraping' && (
                      <span className="text-purple-400">✓</span>
                    )}
                  </button>

                  {/* Ollama (Local) */}
                  <button
                    onClick={() => setSelectedProvider('ollama')}
                    className={`w-full flex items-center gap-4 p-4 rounded-xl transition-all ${
                      selectedProvider === 'ollama'
                        ? 'bg-green-600/20 border-2 border-green-500'
                        : 'bg-slate-800/50 border-2 border-transparent hover:border-slate-600'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-lg bg-green-600/30 flex items-center justify-center">
                      <span className="text-xl">🖥️</span>
                    </div>
                    <div className="text-left flex-1">
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-white">Ollama (Local AI)</p>
                        {getOllamaStatusBadge()}
                      </div>
                      <p className="text-sm text-slate-400">Run open-source models locally (Llama2, Mistral, etc.)</p>
                    </div>
                    {selectedProvider === 'ollama' && (
                      <span className="text-green-400">✓</span>
                    )}
                  </button>

                  {/* OpenAI */}
                  <button
                    onClick={() => setSelectedProvider('openai')}
                    className={`w-full flex items-center gap-4 p-4 rounded-xl transition-all ${
                      selectedProvider === 'openai'
                        ? 'bg-blue-600/20 border-2 border-blue-500'
                        : 'bg-slate-800/50 border-2 border-transparent hover:border-slate-600'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-lg bg-blue-600/30 flex items-center justify-center">
                      <span className="text-xl">🔑</span>
                    </div>
                    <div className="text-left flex-1">
                      <p className="font-medium text-white">OpenAI (Cloud)</p>
                      <p className="text-sm text-slate-400">GPT-4, GPT-3.5 Turbo (requires API key)</p>
                    </div>
                    {selectedProvider === 'openai' && (
                      <span className="text-blue-400">✓</span>
                    )}
                  </button>
                </div>
              </div>

              {/* Ollama URL Configuration */}
              {selectedProvider === 'ollama' && (
                <div className="bg-slate-800/50 rounded-xl p-4">
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Ollama Server URL
                  </label>
                  <input
                    type="text"
                    value={ollamaUrl}
                    onChange={(e) => setOllamaUrl(e.target.value)}
                    placeholder="http://localhost:11434"
                    className="w-full bg-slate-900/50 border border-slate-700 rounded-lg px-4 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-green-500"
                  />
                  <button
                    onClick={checkOllamaStatus}
                    className="mt-2 text-xs text-green-400 hover:text-green-300"
                  >
                    🔄 Refresh Status
                  </button>
                </div>
              )}

              {/* OpenAI API Key */}
              {selectedProvider === 'openai' && (
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    {t('settings.apiKey')}
                  </label>
                  <input
                    type="password"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder="sk-..."
                    className="w-full bg-slate-800/50 border border-slate-700 rounded-xl px-4 py-3 text-white placeholder-slate-400 focus:outline-none focus:border-blue-500"
                  />
                  <p className="text-xs text-slate-500 mt-2">
                    {t('settings.apiKeyHint')}
                  </p>
                </div>
              )}

              {/* Web Scraping Options */}
              {selectedProvider === 'web-scraping' && (
                <div className="space-y-4">
                  <div className="bg-blue-900/20 border border-blue-800/30 rounded-xl p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-xl">🔍</span>
                      <h4 className="font-medium text-blue-300">How It Works</h4>
                    </div>
                    <ul className="text-sm text-blue-200 space-y-1">
                      <li>• <strong>Real-time web scraping</strong> for latest information</li>
                      <li>• <strong>Searches DuckDuckGo</strong> for relevant answers</li>
                      <li>• <strong>Extracts content</strong> from top sources</li>
                      <li>• <strong>Smart fallback</strong> when offline</li>
                      <li>• <strong>Multi-language support</strong> - responds in your language</li>
                    </ul>
                  </div>
                  
                  <label className="flex items-center justify-between p-4 bg-slate-800/50 rounded-xl cursor-pointer">
                    <div>
                      <p className="font-medium text-white">🌐 Enable Web Scraping</p>
                      <p className="text-sm text-slate-400">Search the web for latest information</p>
                    </div>
                    <div
                      onClick={() => setWebScrapingEnabled(!webScrapingEnabled)}
                      className={`w-12 h-6 rounded-full transition-all ${webScrapingEnabled ? 'bg-blue-600' : 'bg-slate-600'}`}
                    >
                      <div
                        className={`w-5 h-5 bg-white rounded-full shadow-lg transform transition-all ${
                          webScrapingEnabled ? 'translate-x-6' : 'translate-x-0.5'
                        } mt-0.5`}
                      />
                    </div>
                  </label>
                </div>
              )}
            </div>
          )}

          {/* Storage Management Tab */}
          {activeTab === 'storage' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-white mb-4">📦 Local Storage Management</h3>
                
                {/* Main Storage Card */}
                <div className="bg-gradient-to-r from-blue-900/30 to-purple-900/30 rounded-xl p-6 mb-4 border border-blue-800/30">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-4">
                      <div className="w-16 h-16 rounded-2xl bg-blue-600/20 flex items-center justify-center">
                        <span className="text-3xl">💾</span>
                      </div>
                      <div>
                        <p className="text-xl text-white font-bold">50 GB Storage</p>
                        <p className="text-sm text-slate-400">Compressed offline data</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-3xl font-bold text-blue-400">~500 GB</p>
                      <p className="text-xs text-slate-400">Uncompressed capacity</p>
                    </div>
                  </div>
                  
                  {/* Progress Bar */}
                  <div className="w-full h-4 bg-slate-700 rounded-full overflow-hidden mb-3">
                    <div className="h-full bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 rounded-full transition-all duration-500" style={{ width: '5%' }} />
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-400">Used: ~2.5 GB (5%)</span>
                    <span className="text-slate-400">Available: ~47.5 GB</span>
                  </div>
                </div>

                {/* Sync Status Card */}
                <div className="bg-slate-800/50 rounded-xl p-5 mb-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-white font-medium flex items-center gap-2">
                        <span className="w-3 h-3 rounded-full bg-green-500 animate-pulse"></span>
                        Online - Ready to Sync
                      </p>
                      <p className="text-xs text-slate-400 mt-1">Last sync: {new Date().toLocaleString()}</p>
                    </div>
                    <div className="flex gap-2">
                      <button className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm transition-all flex items-center gap-2">
                        <span>🔄</span> Sync Now
                      </button>
                    </div>
                  </div>
                </div>

                {/* Storage Breakdown */}
                <div className="bg-slate-800/50 rounded-xl p-5 mb-4">
                  <h4 className="text-sm font-medium text-white mb-4 flex items-center gap-2">
                    📊 Storage Breakdown
                  </h4>
                  <div className="space-y-3">
                    <div className="flex justify-between items-center p-3 bg-slate-900/50 rounded-lg">
                      <span className="text-slate-300">🧠 Knowledge Base</span>
                      <span className="text-white font-medium">~1.5 GB</span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-slate-900/50 rounded-lg">
                      <span className="text-slate-300">🌐 Web Cache</span>
                      <span className="text-white font-medium">~500 MB</span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-slate-900/50 rounded-lg">
                      <span className="text-slate-300">💬 Chat History</span>
                      <span className="text-white font-medium">~100 MB</span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-slate-900/50 rounded-lg">
                      <span className="text-slate-300">🗣️ Voice Models</span>
                      <span className="text-white font-medium">~400 MB</span>
                    </div>
                  </div>
                </div>

                {/* Offline Features */}
                <div className="bg-green-900/20 border border-green-800/30 rounded-xl p-5 mb-4">
                  <h4 className="text-sm font-medium text-green-300 mb-3 flex items-center gap-2">
                    ✨ Offline Capabilities
                  </h4>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-green-900/30 rounded-lg p-3">
                      <p className="text-green-200 text-sm font-medium">🔄 Auto Sync</p>
                      <p className="text-green-300/70 text-xs">Syncs automatically when online</p>
                    </div>
                    <div className="bg-green-900/30 rounded-lg p-3">
                      <p className="text-green-200 text-sm font-medium">📦 10x Compression</p>
                      <p className="text-green-300/70 text-xs">Store 10x more data</p>
                    </div>
                    <div className="bg-green-900/30 rounded-lg p-3">
                      <p className="text-green-200 text-sm font-medium">🧠 Smart Learning</p>
                      <p className="text-green-300/70 text-xs">Learns from usage patterns</p>
                    </div>
                    <div className="bg-green-900/30 rounded-lg p-3">
                      <p className="text-green-200 text-sm font-medium">⚡ Priority Sync</p>
                      <p className="text-green-300/70 text-xs">Most used data first</p>
                    </div>
                  </div>
                </div>

                {/* Clear Cache Button */}
                <button className="w-full p-4 bg-red-900/20 border border-red-800/30 rounded-xl text-red-400 hover:bg-red-900/30 hover:text-red-300 transition-all flex items-center justify-center gap-2">
                  <span>🗑️</span> Clear All Cached Data
                </button>
              </div>
            </div>
          )}

          {activeTab === 'voice' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-white mb-4">{t('settings.voiceSettings')}</h3>
                <div className="space-y-4">
                  <label className="flex items-center justify-between p-4 bg-slate-800/50 rounded-xl cursor-pointer">
                    <div>
                      <p className="font-medium text-white">{t('settings.enableVoice')}</p>
                      <p className="text-sm text-slate-400">{t('settings.enableVoiceDesc')}</p>
                    </div>
                    <div
                      onClick={() => setVoiceEnabled(!voiceEnabled)}
                      className={`w-12 h-6 rounded-full transition-all ${voiceEnabled ? 'bg-blue-600' : 'bg-slate-600'}`}
                    >
                      <div
                        className={`w-5 h-5 bg-white rounded-full shadow-lg transform transition-all ${
                          voiceEnabled ? 'translate-x-6' : 'translate-x-0.5'
                        } mt-0.5`}
                      />
                    </div>
                  </label>

                  <label className="flex items-center justify-between p-4 bg-slate-800/50 rounded-xl cursor-pointer">
                    <div>
                      <p className="font-medium text-white">🔍 Auto-detect Language</p>
                      <p className="text-sm text-slate-400">Automatically detect language from speech</p>
                    </div>
                    <div
                      onClick={() => setAutoDetectLanguage(!autoDetectLanguage)}
                      className={`w-12 h-6 rounded-full transition-all ${autoDetectLanguage ? 'bg-purple-600' : 'bg-slate-600'}`}
                    >
                      <div
                        className={`w-5 h-5 bg-white rounded-full shadow-lg transform transition-all ${
                          autoDetectLanguage ? 'translate-x-6' : 'translate-x-0.5'
                        } mt-0.5`}
                      />
                    </div>
                  </label>

                  {autoDetectLanguage && (
                    <div className="bg-purple-900/20 border border-purple-800/30 rounded-xl p-4">
                      <p className="text-sm text-purple-300">
                        🎯 <strong>Smart Language Detection:</strong> The AI will automatically detect and switch to Hindi, Marathi, Tamil, Telugu, Kannada, Punjabi, or Urdu based on your speech patterns.
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <div>
                <h4 className="text-sm font-medium text-slate-300 mb-3">Supported Languages</h4>
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { code: 'en-US', name: 'English', flag: '🇬🇧' },
                    { code: 'hi-IN', name: 'Hindi', flag: '🇮🇳' },
                    { code: 'mr-IN', name: 'Marathi', flag: '🇮🇳' },
                    { code: 'ta-IN', name: 'Tamil', flag: '🇮🇳' },
                    { code: 'te-IN', name: 'Telugu', flag: '🇮🇳' },
                    { code: 'kn-IN', name: 'Kannada', flag: '🇮🇳' },
                    { code: 'pa-IN', name: 'Punjabi', flag: '🇮🇳' },
                    { code: 'ur-PK', name: 'Urdu', flag: '🇵🇰' }
                  ].map((lang) => (
                    <div key={lang.code} className="flex items-center gap-2 p-2 bg-slate-800/30 rounded-lg">
                      <span>{lang.flag}</span>
                      <span className="text-xs text-slate-300">{lang.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'appearance' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-white mb-4">{t('settings.theme')}</h3>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { id: 'dark', name: 'Dark', icon: '🌙', preview: 'bg-slate-900' },
                    { id: 'light', name: 'Light', icon: '☀️', preview: 'bg-slate-100' },
                    { id: 'system', name: 'System', icon: '💻', preview: 'bg-gradient-to-r from-slate-900 to-slate-100' }
                  ].map((themeOption) => (
                    <button
                      key={themeOption.id}
                      onClick={() => setTheme(themeOption.id)}
                      className={`p-4 rounded-xl transition-all ${
                        theme === themeOption.id
                          ? 'bg-blue-600/20 border-2 border-blue-500'
                          : 'bg-slate-800/50 border-2 border-transparent hover:border-slate-600'
                      }`}
                    >
                      <div className={`w-12 h-12 rounded-lg ${themeOption.preview} mx-auto mb-2`} />
                      <span className="text-lg">{themeOption.icon}</span>
                      <p className="text-sm font-medium text-white mt-1">{themeOption.name}</p>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'general' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-white mb-4">{t('settings.generalSettings')}</h3>
                <div className="space-y-4">
                  <label className="flex items-center justify-between p-4 bg-slate-800/50 rounded-xl cursor-pointer">
                    <div>
                      <p className="font-medium text-white">{t('settings.autoLaunch')}</p>
                      <p className="text-sm text-slate-400">{t('settings.autoLaunchDesc')}</p>
                    </div>
                    <div
                      onClick={() => setAutoLaunch(!autoLaunch)}
                      className={`w-12 h-6 rounded-full transition-all ${autoLaunch ? 'bg-blue-600' : 'bg-slate-600'}`}
                    >
                      <div
                        className={`w-5 h-5 bg-white rounded-full shadow-lg transform transition-all ${
                          autoLaunch ? 'translate-x-6' : 'translate-x-0.5'
                        } mt-0.5`}
                      />
                    </div>
                  </label>

                  <label className="flex items-center justify-between p-4 bg-slate-800/50 rounded-xl cursor-pointer">
                    <div>
                      <p className="font-medium text-white">{t('settings.minimizeToTray')}</p>
                      <p className="text-sm text-slate-400">{t('settings.minimizeToTrayDesc')}</p>
                    </div>
                    <div
                      onClick={() => setMinimizeToTray(!minimizeToTray)}
                      className={`w-12 h-6 rounded-full transition-all ${minimizeToTray ? 'bg-blue-600' : 'bg-slate-600'}`}
                    >
                      <div
                        className={`w-5 h-5 bg-white rounded-full shadow-lg transform transition-all ${
                          minimizeToTray ? 'translate-x-6' : 'translate-x-0.5'
                        } mt-0.5`}
                      />
                    </div>
                  </label>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'about' && (
            <div className="space-y-6 text-center">
              <div className="w-24 h-24 mx-auto rounded-2xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
                <span className="text-5xl">🤖</span>
              </div>
              <div>
                <h3 className="text-2xl font-bold text-white">AI OS Assistant</h3>
                <p className="text-slate-400">Version 1.0.0</p>
              </div>
              <p className="text-slate-400 max-w-md mx-auto">
                {t('settings.aboutDesc')}
              </p>
              <div className="flex justify-center gap-4 text-sm flex-wrap">
                <span className="px-3 py-1 bg-slate-800 rounded-full text-slate-400">🌐 Web Scraping</span>
                <span className="px-3 py-1 bg-slate-800 rounded-full text-slate-400">🖥️ Ollama Support</span>
                <span className="px-3 py-1 bg-slate-800 rounded-full text-slate-400">💾 50GB Offline</span>
                <span className="px-3 py-1 bg-slate-800 rounded-full text-slate-400">🔍 Auto-detect</span>
              </div>
              <div className="pt-4 border-t border-slate-700/50">
                <p className="text-xs text-slate-500">
                  Built with ❤️ using Electron, React, and Tailwind CSS
                </p>
              </div>
            </div>
          )}

          {/* Save Button */}
          <div className="mt-8 pt-6 border-t border-slate-700/50 flex items-center justify-between">
            {saveStatus && <span className="text-sm">{saveStatus}</span>}
            <button
              onClick={saveSettings}
              className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium transition-all"
            >
              💾 {t('settings.save')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsPanel;