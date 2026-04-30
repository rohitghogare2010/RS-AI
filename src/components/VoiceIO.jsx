import React, { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import useVoiceInput from '../hooks/useVoiceInput';
import useVoiceOutput from '../hooks/useVoiceOutput';

const VoiceIO = ({ onTextGenerated }) => {
  const { t } = useTranslation();
  const [mode, setMode] = useState('voice-to-text'); // 'voice-to-text' or 'text-to-voice'
  const [transcribedText, setTranscribedText] = useState('');
  const [outputText, setOutputText] = useState('');
  
  const {
    isListening,
    transcript,
    finalTranscript,
    error: voiceError,
    startListening,
    stopListening,
    resetTranscript,
    autoDetectedLang,
    autoDetectedLangName,
    isAutoDetectEnabled,
    toggleAutoDetect,
    setLanguage
  } = useVoiceInput();
  
  const {
    isSpeaking,
    isSupported: ttsSupported,
    speak,
    stop: stopSpeaking
  } = useVoiceOutput();

  const [selectedLanguage, setSelectedLanguage] = useState('en-US');

  // Update transcribed text when final transcript is available
  useEffect(() => {
    if (finalTranscript) {
      setTranscribedText(finalTranscript);
      onTextGenerated?.(finalTranscript);
    }
  }, [finalTranscript, onTextGenerated]);

  // Sync selected language with voice input
  useEffect(() => {
    setLanguage(selectedLanguage);
  }, [selectedLanguage, setLanguage]);

  const handleStartVoiceInput = () => {
    resetTranscript();
    startListening(selectedLanguage);
  };

  const handleStopVoiceInput = () => {
    stopListening();
  };

  const handleSpeakText = () => {
    if (outputText.trim()) {
      speak(outputText, { lang: selectedLanguage });
    }
  };

  const handleStopSpeaking = () => {
    stopSpeaking();
  };

  const clearAll = () => {
    setTranscribedText('');
    setOutputText('');
    resetTranscript();
  };

  const handleLanguageChange = (e) => {
    const lang = e.target.value;
    setSelectedLanguage(lang);
    setLanguage(lang);
  };

  return (
    <div className="h-full flex flex-col glass-effect rounded-2xl overflow-hidden">
      {/* Header */}
      <div className="px-6 py-4 border-b border-slate-700/50">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-white">{t('voice.title')}</h2>
            <p className="text-xs text-slate-400">{t('voice.description')}</p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setMode('voice-to-text')}
              className={`px-4 py-2 rounded-lg transition-all ${
                mode === 'voice-to-text'
                  ? 'bg-purple-600 text-white'
                  : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              🎤 {t('voice.voiceToText')}
            </button>
            <button
              onClick={() => setMode('text-to-voice')}
              className={`px-4 py-2 rounded-lg transition-all ${
                mode === 'text-to-voice'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              🔊 {t('voice.textToVoice')}
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 p-6 flex flex-col items-center justify-center">
        {mode === 'voice-to-text' ? (
          <div className="w-full max-w-2xl text-center">
            {/* Auto-detected Language Badge */}
            {autoDetectedLang && isListening && (
              <div className="mb-4 inline-flex items-center gap-2 bg-blue-600/20 text-blue-400 px-4 py-2 rounded-full">
                <span className="w-2 h-2 bg-blue-400 rounded-full animate-pulse"></span>
                <span>{t('voice.autoDetected')}: {autoDetectedLangName || autoDetectedLang}</span>
              </div>
            )}

            {/* Voice Animation Circle */}
            <div className="relative w-48 h-48 mx-auto mb-8">
              <div
                className={`absolute inset-0 rounded-full bg-gradient-to-br from-purple-500 to-pink-600 transition-all duration-300 ${
                  isListening ? 'voice-pulse scale-100 opacity-80' : 'scale-95 opacity-50'
                }`}
              />
              {/* Sound wave visualization when listening */}
              {isListening && (
                <>
                  <div className="absolute inset-2 rounded-full bg-purple-500/30 animate-ping"></div>
                  <div className="absolute inset-4 rounded-full bg-purple-500/20 animate-ping" style={{ animationDelay: '0.5s' }}></div>
                </>
              )}
              <div
                className={`absolute inset-4 rounded-full bg-slate-800 flex items-center justify-center cursor-pointer transition-all duration-300 ${
                  isListening ? 'ring-4 ring-purple-500' : 'hover:ring-2 hover:ring-purple-400'
                }`}
                onClick={isListening ? handleStopVoiceInput : handleStartVoiceInput}
              >
                <span className={`text-6xl ${isListening ? 'animate-pulse' : ''}`}>
                  {isListening ? '🔴' : '🎤'}
                </span>
              </div>
            </div>

            {/* Status */}
            <div className="mb-6">
              <p className="text-lg text-white mb-1">
                {isListening ? t('voice.listening') : t('voice.clickToSpeak')}
              </p>
              <p className="text-sm text-slate-400">
                {isListening ? t('voice.listeningDesc') : t('voice.clickToSpeakDesc')}
              </p>
            </div>

            {/* Language Controls */}
            <div className="mb-6 flex items-center justify-center gap-4 flex-wrap">
              <select
                value={selectedLanguage}
                onChange={handleLanguageChange}
                className="bg-slate-800 text-slate-200 px-4 py-2 rounded-lg border border-slate-600"
              >
                <option value="en-US">🇬🇧 English</option>
                <option value="hi-IN">🇮🇳 हिंदी</option>
                <option value="mr-IN">🇮🇳 मराठी</option>
                <option value="ta-IN">🇮🇳 தமிழ்</option>
                <option value="te-IN">🇮🇳 తెలుగు</option>
                <option value="kn-IN">🇮🇳 ಕನ್ನಡ</option>
                <option value="pa-IN">🇮🇳 ਪੰਜਾਬੀ</option>
                <option value="ur-PK">🇵🇰 اردو</option>
              </select>
              
              {/* Auto-detect Toggle */}
              <button
                onClick={toggleAutoDetect}
                className={`px-4 py-2 rounded-lg border transition-all flex items-center gap-2 ${
                  isAutoDetectEnabled
                    ? 'bg-blue-600/20 border-blue-500 text-blue-400'
                    : 'bg-slate-800 border-slate-600 text-slate-400'
                }`}
              >
                <span>🔍</span>
                <span>{t('voice.autoDetect')}</span>
                <span className={`w-2 h-2 rounded-full ${isAutoDetectEnabled ? 'bg-green-400' : 'bg-slate-500'}`}></span>
              </button>
            </div>

            {/* Live Transcript */}
            {(transcript || isListening) && (
              <div className="bg-slate-800/50 rounded-xl p-4 mb-4">
                <p className="text-white text-lg font-medium">
                  {transcript || t('voice.speaking')}
                  {isListening && (
                    <span className="inline-block ml-1 animate-pulse">|</span>
                  )}
                </p>
              </div>
            )}

            {/* Transcribed Text Output */}
            {transcribedText && (
              <div className="bg-slate-800 rounded-xl p-4 text-left w-full">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-slate-400">{t('voice.transcript')}</span>
                    {autoDetectedLang && (
                      <span className="text-xs bg-purple-600/30 text-purple-300 px-2 py-0.5 rounded-full">
                        {autoDetectedLangName || autoDetectedLang}
                      </span>
                    )}
                  </div>
                  <button
                    onClick={() => navigator.clipboard.writeText(transcribedText)}
                    className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1"
                  >
                    📋 {t('voice.copy')}
                  </button>
                </div>
                <p className="text-white whitespace-pre-wrap">{transcribedText}</p>
              </div>
            )}

            {/* Error */}
            {voiceError && (
              <div className="bg-red-900/50 text-red-300 rounded-lg px-4 py-2 text-sm mt-4">
                ⚠️ {voiceError}
              </div>
            )}
          </div>
        ) : (
          <div className="w-full max-w-2xl">
            {/* Text Input */}
            <div className="mb-6">
              <label className="block text-sm text-slate-400 mb-2">{t('voice.enterText')}</label>
              <textarea
                value={outputText}
                onChange={(e) => setOutputText(e.target.value)}
                placeholder={t('voice.textPlaceholder')}
                className="w-full h-40 bg-slate-800/50 border border-slate-700 rounded-xl px-4 py-3 text-white placeholder-slate-400 resize-none focus:outline-none focus:border-emerald-500"
              />
            </div>

            {/* Language Selector */}
            <div className="mb-6 flex items-center justify-center gap-4">
              <select
                value={selectedLanguage}
                onChange={(e) => setSelectedLanguage(e.target.value)}
                className="bg-slate-800 text-slate-200 px-4 py-2 rounded-lg border border-slate-600"
              >
                <option value="en-US">🇬🇧 English</option>
                <option value="hi-IN">🇮🇳 हिंदी</option>
                <option value="mr-IN">🇮🇳 मराठी</option>
                <option value="ta-IN">🇮🇳 தமிழ்</option>
                <option value="te-IN">🇮🇳 తెలుగు</option>
                <option value="kn-IN">🇮🇳 ಕನ್ನಡ</option>
                <option value="pa-IN">🇮🇳 ਪੰਜਾਬੀ</option>
                <option value="ur-PK">🇵🇰 اردو</option>
              </select>
            </div>

            {/* Controls */}
            <div className="flex justify-center gap-4">
              <button
                onClick={handleSpeakText}
                disabled={!outputText.trim() || isSpeaking}
                className="px-8 py-4 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-700 disabled:cursor-not-allowed text-white rounded-xl font-medium transition-all flex items-center gap-2"
              >
                <span className="text-2xl">🔊</span>
                {t('voice.speak')}
              </button>
              {isSpeaking && (
                <button
                  onClick={handleStopSpeaking}
                  className="px-8 py-4 bg-red-600 hover:bg-red-700 text-white rounded-xl font-medium transition-all flex items-center gap-2"
                >
                  <span className="text-2xl">⏹️</span>
                  {t('voice.stop')}
                </button>
              )}
            </div>

            {/* TTS Not Supported */}
            {!ttsSupported && (
              <div className="bg-yellow-900/50 text-yellow-300 rounded-lg px-4 py-2 text-sm mt-4 text-center">
                ⚠️ {t('voice.ttsNotSupported')}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer Actions */}
      <div className="p-4 border-t border-slate-700/50 flex justify-center gap-4">
        <button
          onClick={clearAll}
          className="px-6 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition-all"
        >
          🗑️ {t('voice.clear')}
        </button>
      </div>
    </div>
  );
};

export default VoiceIO;