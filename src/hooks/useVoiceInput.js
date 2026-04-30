import { useState, useEffect, useRef, useCallback } from 'react';

// Language detection based on speech patterns and common words
const detectLanguageFromText = (text) => {
  const normalized = text.toLowerCase().trim();
  
  // Hindi/Marathi indicators
  const hindiChars = /[\u0900-\u097F]/;
  const hindiWords = ['kya', 'hai', 'nahi', 'mein', 'ka', 'ki', 'ko', 'se', 'aur', 'yeh', 'woh', 'kar', 'raha', 'hain', 'mujhe', 'tum', 'apna'];
  const marathiWords = ['kay', 'ahi', 'nahi', 'madhe', 'cha', 'chi', 'la', 'punha', 'ani', 'he', 'to', 'karnar', 'hota', 'ahet'];
  
  // Tamil indicators
  const tamilChars = /[\u0B80-\u0BFF]/;
  const tamilWords = ['enna', 'una', 'sellam', 'vama', 'irukku', ' pola', 'nan', 'unakku'];
  
  // Telugu indicators
  const teluguChars = /[\u0C00-\u0C7F]/;
  const teluguWords = ['em', 'kaadhu', 'ledhu', 'choodu', 'andi', 'ra', 'vundi', 'nenu'];
  
  // Kannada indicators
  const kannadaChars = /[\u0C80-\u0CFF]/;
  const kannadaWords = ['yaav', 'ill', 'helodu', 'baraliru', ' nodidde', 'nanu'];
  
  // Punjabi indicators
  const punjabiChars = /[\u0A00-\u0A7F]/;
  const punjabiWords = ['ki', 'hai', 'ni', 'te', 'na', 'aa', 've', 'ho'];
  
  // Urdu indicators
  const urduChars = /[\u0600-\u06FF]/;
  const urduWords = ['kya', 'hai', 'nahi', 'ke', 'mein', 'aur', 'yeh', 'woh', 'hai', 'ki'];
  
  // Check for native script first
  if (hindiChars.test(normalized) || marathiWords.some(w => normalized.includes(w))) {
    // Distinguish Hindi from Marathi
    if (marathiWords.some(w => normalized.includes(w))) return 'mr-IN';
    return 'hi-IN';
  }
  if (tamilChars.test(normalized) || tamilWords.some(w => normalized.includes(w))) return 'ta-IN';
  if (teluguChars.test(normalized) || teluguWords.some(w => normalized.includes(w))) return 'te-IN';
  if (kannadaChars.test(normalized) || kannadaWords.some(w => normalized.includes(w))) return 'kn-IN';
  if (punjabiChars.test(normalized) || punjabiWords.some(w => normalized.includes(w))) return 'pa-IN';
  if (urduChars.test(normalized) && !hindiChars.test(normalized)) return 'ur-PK';
  
  // Default to English
  return 'en-US';
};

// Get language display name
const getLanguageName = (langCode) => {
  const names = {
    'hi-IN': 'Hindi',
    'mr-IN': 'Marathi',
    'ta-IN': 'Tamil',
    'te-IN': 'Telugu',
    'kn-IN': 'Kannada',
    'pa-IN': 'Punjabi',
    'ur-PK': 'Urdu',
    'en-US': 'English'
  };
  return names[langCode] || 'English';
};

const useVoiceInput = (initialLanguage = 'en-US') => {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [finalTranscript, setFinalTranscript] = useState('');
  const [error, setError] = useState(null);
  const [isSupported, setIsSupported] = useState(false);
  const [autoDetectedLang, setAutoDetectedLang] = useState(null);
  const [isAutoDetectEnabled, setIsAutoDetectEnabled] = useState(true);
  
  const recognitionRef = useRef(null);
  const streamRef = useRef(null);
  const currentLanguageRef = useRef(initialLanguage);

  useEffect(() => {
    // Check for Web Speech API support
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    
    if (SpeechRecognition) {
      setIsSupported(true);
      const recognition = new SpeechRecognition();
      
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = currentLanguageRef.current;
      
      recognition.onstart = () => {
        setIsListening(true);
        setError(null);
      };
      
      recognition.onresult = (event) => {
        let interimTranscript = '';
        let final = '';
        
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const text = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            final += text + ' ';
          } else {
            interimTranscript += text;
          }
        }
        
        setTranscript(interimTranscript);
        
        // Auto-detect language from speech if enabled
        if (isAutoDetectEnabled && (interimTranscript || final)) {
          const detectedLang = detectLanguageFromText(interimTranscript + final);
          if (detectedLang !== 'en-US' && detectedLang !== autoDetectedLang) {
            setAutoDetectedLang(detectedLang);
            // Update recognition language if different
            if (detectedLang !== currentLanguageRef.current) {
              currentLanguageRef.current = detectedLang;
              recognition.lang = detectedLang;
            }
          }
        }
        
        if (final.trim()) {
          setFinalTranscript(prev => prev + final);
        }
      };
      
      recognition.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        
        switch (event.error) {
          case 'not-allowed':
            setError('Microphone access denied. Please allow microphone permissions.');
            break;
          case 'no-speech':
            setError('No speech detected. Please try again.');
            break;
          case 'network':
            setError('Network error. Please check your connection.');
            break;
          default:
            setError(`Error: ${event.error}`);
        }
        
        setIsListening(false);
      };
      
      recognition.onend = () => {
        setIsListening(false);
        // If we have interim results, convert to final
        if (transcript.trim()) {
          setFinalTranscript(prev => prev + transcript);
        }
      };
      
      recognition.onlangchange = () => {
        console.log('Language changed to:', recognition.lang);
      };
      
      recognitionRef.current = recognition;
    }
  }, []);

  const startListening = useCallback(async (forceLanguage = null) => {
    if (!isSupported) {
      setError('Speech recognition is not supported in this browser.');
      return;
    }
    
    setError(null);
    
    try {
      // Request microphone permission
      streamRef.current = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      if (recognitionRef.current) {
        // Use forced language or current language
        const lang = forceLanguage || currentLanguageRef.current;
        recognitionRef.current.lang = lang;
        currentLanguageRef.current = lang;
        recognitionRef.current.start();
      }
    } catch (err) {
      console.error('Failed to start voice input:', err);
      setError('Failed to access microphone. Please check permissions.');
    }
  }, [isSupported]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    
    setIsListening(false);
  }, []);

  const resetTranscript = useCallback(() => {
    setTranscript('');
    setFinalTranscript('');
    setError(null);
    setAutoDetectedLang(null);
  }, []);

  const toggleAutoDetect = useCallback(() => {
    setIsAutoDetectEnabled(prev => !prev);
  }, []);

  const setLanguage = useCallback((lang) => {
    currentLanguageRef.current = lang;
    if (recognitionRef.current) {
      recognitionRef.current.lang = lang;
    }
  }, []);

  return {
    isListening,
    transcript,
    finalTranscript,
    error,
    isSupported,
    autoDetectedLang,
    autoDetectedLangName: autoDetectedLang ? getLanguageName(autoDetectedLang) : null,
    isAutoDetectEnabled,
    startListening,
    stopListening,
    resetTranscript,
    toggleAutoDetect,
    setLanguage,
    getLanguageName
  };
};

export default useVoiceInput;