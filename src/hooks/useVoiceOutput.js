import { useState, useEffect, useRef, useCallback } from 'react';

const useVoiceOutput = () => {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isSupported, setIsSupported] = useState(false);
  const [availableVoices, setAvailableVoices] = useState([]);
  const [selectedVoice, setSelectedVoice] = useState(null);
  
  const utteranceRef = useRef(null);

  useEffect(() => {
    // Check for Web Speech API support
    if ('speechSynthesis' in window) {
      setIsSupported(true);
      
      // Load voices
      const loadVoices = () => {
        const voices = window.speechSynthesis.getVoices();
        setAvailableVoices(voices);
        
        // Try to find a good voice for the current language
        const preferred = voices.find(v => 
          v.lang.startsWith('en') && v.localService
        ) || voices[0];
        
        if (preferred) {
          setSelectedVoice(preferred);
        }
      };
      
      // Voices may load async
      loadVoices();
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
    
    return () => {
      if (window.speechSynthesis) {
        window.speechSynthesis.onvoiceschanged = null;
      }
    };
  }, []);

  const speak = useCallback((text, options = {}) => {
    if (!isSupported) {
      console.warn('Speech synthesis not supported');
      return;
    }
    
    // Cancel any ongoing speech
    window.speechSynthesis.cancel();
    
    const utterance = new SpeechSynthesisUtterance(text);
    
    // Apply options
    if (options.rate !== undefined) {
      utterance.rate = options.rate;
    }
    if (options.pitch !== undefined) {
      utterance.pitch = options.pitch;
    }
    if (options.volume !== undefined) {
      utterance.volume = options.volume;
    }
    
    // Set voice if provided
    if (options.voice) {
      utterance.voice = options.voice;
    } else if (selectedVoice) {
      utterance.voice = selectedVoice;
    }
    
    // Event handlers
    utterance.onstart = () => {
      setIsSpeaking(true);
    };
    
    utterance.onend = () => {
      setIsSpeaking(false);
    };
    
    utterance.onerror = (event) => {
      console.error('Speech synthesis error:', event.error);
      setIsSpeaking(false);
    };
    
    utteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  }, [isSupported, selectedVoice]);

  const stop = useCallback(() => {
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  }, []);

  const pause = useCallback(() => {
    if (window.speechSynthesis) {
      window.speechSynthesis.pause();
    }
  }, []);

  const resume = useCallback(() => {
    if (window.speechSynthesis) {
      window.speechSynthesis.resume();
    }
  }, []);

  const getVoicesByLanguage = useCallback((langCode) => {
    return availableVoices.filter(voice => 
      voice.lang.startsWith(langCode)
    );
  }, [availableVoices]);

  return {
    isSpeaking,
    isSupported,
    availableVoices,
    selectedVoice,
    setSelectedVoice,
    speak,
    stop,
    pause,
    resume,
    getVoicesByLanguage
  };
};

export default useVoiceOutput;