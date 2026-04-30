import React, { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import useCustomAI from '../hooks/useCustomAI';

const ChatInterface = () => {
  const { t, i18n } = useTranslation();
  const [inputText, setInputText] = useState('');
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  
  const {
    messages,
    isLoading,
    error,
    isOnline,
    processMessage,
    clearHistory
  } = useCustomAI();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async () => {
    if (!inputText.trim() || isLoading) return;
    await processMessage(inputText);
    setInputText('');
    inputRef.current?.focus();
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const formatTime = (date) => {
    return new Date(date).toLocaleTimeString(i18n.language, {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getLanguageDisplay = (lang) => {
    const langMap = {
      'en': 'English',
      'hi': 'हिंदी',
      'mr': 'मराठी',
      'ta': 'தமிழ்',
      'te': 'తెలుగు',
      'kn': 'ಕನ್ನಡ',
      'pa': 'ਪੰਜਾਬੀ',
      'ur': 'اردو'
    };
    return langMap[lang] || 'English';
  };

  return (
    <div className="h-full flex flex-col glass-effect rounded-2xl overflow-hidden">
      {/* Messages Header */}
      <div className="px-6 py-4 border-b border-slate-700/50 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div>
            <h2 className="text-lg font-semibold text-white">{t('chat.title')}</h2>
            <p className="text-xs text-slate-400">{t('chat.description')}</p>
          </div>
          {/* Online/Offline Status */}
          <div className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-green-500' : 'bg-orange-500'}`}></span>
            <span className="text-xs text-slate-400">
              {isOnline ? '🌐 Web Search Active' : '📴 Offline Mode'}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span>🌐 {i18n.language.toUpperCase()}</span>
          </div>
          <button
            onClick={clearHistory}
            className="text-xs text-slate-400 hover:text-white px-3 py-1.5 rounded-lg hover:bg-slate-800 flex items-center gap-1"
          >
            🗑️ {t('chat.clear')}
          </button>
        </div>
      </div>

      {/* Messages Container */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-center">
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-500/20 to-purple-500/20 flex items-center justify-center mb-4">
              <span className="text-4xl">🤖</span>
            </div>
            <h3 className="text-xl font-medium text-white mb-2">{t('chat.welcome')}</h3>
            <p className="text-slate-400 max-w-md">{t('chat.welcomeDesc')}</p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <span className="px-3 py-1 bg-slate-800 rounded-full text-xs text-slate-400">🌐 Web Search</span>
              <span className="px-3 py-1 bg-slate-800 rounded-full text-xs text-slate-400">📚 Open Source AI</span>
              <span className="px-3 py-1 bg-slate-800 rounded-full text-xs text-slate-400">🔍 Real-time scraping</span>
            </div>
          </div>
        )}

        {messages.map((msg, index) => (
          <div
            key={index}
            className={`message-enter flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[75%] rounded-2xl px-4 py-3 ${
                msg.role === 'user'
                  ? 'bg-blue-600 text-white rounded-br-md'
                  : 'bg-slate-800 text-slate-100 rounded-bl-md'
              }`}
            >
              <div className="flex items-start gap-3">
                {msg.role === 'assistant' && (
                  <span className="text-xl">🤖</span>
                )}
                <div className="flex-1 min-w-0">
                  {/* Message content with markdown-like formatting */}
                  <div className="prose prose-invert prose-sm max-w-none">
                    <p className="whitespace-pre-wrap break-words leading-relaxed">
                      {msg.content}
                    </p>
                  </div>
                  
                  {/* Sources (if any from web search) */}
                  {msg.sources && msg.sources.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-slate-700/50">
                      <p className="text-xs text-slate-400 mb-2">📚 Sources:</p>
                      <div className="space-y-1">
                        {msg.sources.slice(0, 2).map((source, i) => (
                          <a
                            key={i}
                            href={source.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block text-xs text-blue-400 hover:text-blue-300 truncate"
                          >
                            {source.title}
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  <span className="text-xs opacity-60 mt-2 block">
                    {formatTime(msg.timestamp)}
                  </span>
                </div>
                {msg.role === 'user' && (
                  <span className="text-xl">👤</span>
                )}
              </div>
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-slate-800 rounded-2xl rounded-bl-md px-4 py-3">
              <div className="flex items-center gap-2">
                <span className="text-xl">🤖</span>
                <div className="flex gap-1">
                  <span className="typing-dot w-2 h-2 bg-slate-400 rounded-full"></span>
                  <span className="typing-dot w-2 h-2 bg-slate-400 rounded-full"></span>
                  <span className="typing-dot w-2 h-2 bg-slate-400 rounded-full"></span>
                </div>
                <span className="text-xs text-slate-400 ml-2">thinking...</span>
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="flex justify-center">
            <div className="bg-red-900/50 text-red-300 rounded-lg px-4 py-2 text-sm flex items-center gap-2">
              <span>⚠️</span>
              <span>{error}</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-4 border-t border-slate-700/50">
        <div className="flex gap-3">
          <textarea
            ref={inputRef}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={handleKeyPress}
            placeholder={t('chat.placeholder')}
            className="flex-1 bg-slate-800/50 border border-slate-700 rounded-xl px-4 py-3 text-white placeholder-slate-400 resize-none focus:outline-none focus:border-blue-500"
            rows={1}
          />
          <button
            onClick={handleSend}
            disabled={!inputText.trim() || isLoading}
            className="px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-700 disabled:cursor-not-allowed text-white rounded-xl font-medium transition-all flex items-center gap-2"
          >
            <span>{isLoading ? '⏳' : '📤'}</span>
            {t('chat.send')}
          </button>
        </div>
        <div className="flex items-center justify-between mt-2">
          <p className="text-xs text-slate-500">
            {t('chat.hint')}
          </p>
          <p className="text-xs text-slate-500">
            Supports: EN, HI, MR, TA, TE, KN, PA, UR
          </p>
        </div>
      </div>
    </div>
  );
};

export default ChatInterface;