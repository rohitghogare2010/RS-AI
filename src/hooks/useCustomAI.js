/**
 * Custom AI Service with Web Scraping, Open Source Integration & Offline Support
 * Features:
 * - Real-time web scraping for latest information
 * - Open source model integration (Ollama, HuggingFace inference)
 * - Offline mode with 50GB local storage
 * - Automatic sync when online
 * - Multi-language support
 * - Compressed data storage
 */

import { useState, useCallback, useRef, useEffect } from 'react';
import { storageManager, syncManager } from './useOfflineAI.js';

// ============================================
// Web Scraper Service
// ============================================

class WebScraperService {
  constructor() {
    this.cache = new Map();
    this.maxCacheSize = 100;
    this.rateLimitDelay = 1000;
    this.lastRequestTime = 0;
  }

  async fetchWithRetry(url, options = {}, retries = 3) {
    for (let i = 0; i < retries; i++) {
      try {
        const now = Date.now();
        const timeSinceLastRequest = now - this.lastRequestTime;
        if (timeSinceLastRequest < this.rateLimitDelay) {
          await new Promise(resolve => 
            setTimeout(resolve, this.rateLimitDelay - timeSinceLastRequest)
          );
        }
        this.lastRequestTime = Date.now();

        const response = await fetch(url, {
          ...options,
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
            'Accept-Language': 'en-US,en;q=0.5',
            ...options.headers
          }
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        return await response.text();
      } catch (error) {
        if (i === retries - 1) throw error;
        await new Promise(resolve => setTimeout(resolve, 1000 * (i + 1)));
      }
    }
  }

  extractTextFromHTML(html) {
    let text = html.replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '');
    text = text.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '');
    text = text.replace(/<nav[^>]*>[\s\S]*?<\/nav>/gi, '');
    text = text.replace(/<header[^>]*>[\s\S]*?<\/header>/gi, '');
    text = text.replace(/<footer[^>]*>[\s\S]*?<\/footer>/gi, '');
    text = text.replace(/<\/?(p|div|br|h[1-6])[^>]*>/gi, '\n');
    text = text.replace(/<[^>]+>/g, ' ');
    text = text.replace(/[\r\n]+/g, '\n');
    text = text.replace(/[ \t]+/g, ' ');
    text = text.trim();
    return text;
  }

  async scrape(url, maxLength = 5000) {
    // Check memory cache first
    const cacheKey = url;
    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey);
    }

    // Check IndexedDB cache
    try {
      const cached = await storageManager.getCachedWebContent(url);
      if (cached) {
        return cached;
      }
    } catch (e) {
      // Continue if cache fails
    }

    try {
      const html = await this.fetchWithRetry(url);
      let text = this.extractTextFromHTML(html);
      
      if (text.length > maxLength) {
        text = text.substring(0, maxLength) + '...';
      }

      if (this.cache.size >= this.maxCacheSize) {
        const firstKey = this.cache.keys().next().value;
        this.cache.delete(firstKey);
      }
      this.cache.set(cacheKey, text);

      // Store in IndexedDB for offline access
      try {
        await storageManager.cacheWebContent(url, text, { scraped: true, timestamp: Date.now() });
        syncManager.addUpdate({ type: 'webcache', url, content: text, metadata: { scraped: true } });
      } catch (e) {
        console.warn('Failed to cache web content:', e);
      }

      return text;
    } catch (error) {
      console.error('Scraping error:', error);
      return null;
    }
  }

  async search(query, maxResults = 5) {
    try {
      const encodedQuery = encodeURIComponent(query);
      const url = `https://html.duckduckgo.com/html/?q=${encodedQuery}`;
      const html = await this.fetchWithRetry(url);
      
      const results = [];
      const resultRegex = /<a class="result__a"[^>]*href="([^"]*)"[^>]*>(.*?)<\/a>[\s\S]*?<a class="result__snippet"[^>]*>(.*?)<\/a>/gi;
      
      let match;
      let count = 0;
      while ((match = resultRegex.exec(html)) !== null && count < maxResults) {
        results.push({
          url: match[1],
          title: this.extractTextFromHTML(match[2]).trim(),
          snippet: this.extractTextFromHTML(match[3]).trim()
        });
        count++;
      }

      return results;
    } catch (error) {
      console.error('Search error:', error);
      return [];
    }
  }

  clearCache() {
    this.cache.clear();
  }
}

// ============================================
// Open Source AI Service
// ============================================

class OpenSourceAIService {
  constructor() {
    this.providers = {
      ollama: {
        baseUrl: 'http://localhost:11434/api/generate',
        defaultModel: 'llama2'
      },
      huggingface: {
        baseUrl: 'https://api-inference.huggingface.co/models',
        apiKey: null
      },
      transformersjs: {
        enabled: false
      }
    };
    this.currentProvider = 'ollama';
    this.isOnline = true;
  }

  setProvider(provider, config = {}) {
    this.currentProvider = provider;
    if (provider === 'ollama' && config.baseUrl) {
      this.providers.ollama.baseUrl = config.baseUrl;
    }
    if (provider === 'huggingface' && config.apiKey) {
      this.providers.huggingface.apiKey = config.apiKey;
    }
  }

  async checkOllamaHealth() {
    try {
      const response = await fetch('http://localhost:11434/api/tags');
      return response.ok;
    } catch {
      return false;
    }
  }

  async generateOllama(prompt, options = {}) {
    const { model = this.providers.ollama.defaultModel, maxTokens = 500 } = options;
    
    const response = await fetch(this.providers.ollama.baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        prompt,
        stream: false,
        options: {
          num_predict: maxTokens
        }
      })
    });

    if (!response.ok) {
      throw new Error(`Ollama error: ${response.status}`);
    }

    const data = await response.json();
    return data.response;
  }

  async generateHuggingFace(prompt, model = 'microsoft/phi-2') {
    if (!this.providers.huggingface.apiKey) {
      throw new Error('HuggingFace API key not configured');
    }

    const response = await fetch(`${this.providers.huggingface.baseUrl}/${model}`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.providers.huggingface.apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        inputs: prompt,
        parameters: { max_new_tokens: 300 }
      })
    });

    if (!response.ok) {
      throw new Error(`HuggingFace error: ${response.status}`);
    }

    const data = await response.json();
    return Array.isArray(data) ? data[0].generated_text : data.generated_text;
  }

  async generate(prompt, options = {}) {
    try {
      if (this.currentProvider === 'ollama') {
        return await this.generateOllama(prompt, options);
      } else if (this.currentProvider === 'huggingface') {
        return await this.generateHuggingFace(prompt, options.model);
      }
    } catch (error) {
      console.error('AI generation error:', error);
      throw error;
    }
  }
}

// Singleton instances
const webScraper = new WebScraperService();
const openSourceAI = new OpenSourceAIService();

// ============================================
// Custom AI Assistant Hook with Offline Support
// ============================================

export const useCustomAI = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [conversationHistory, setConversationHistory] = useState([]);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [aiProvider, setAiProvider] = useState('web-scraping');
  const [isSyncing, setIsSyncing] = useState(false);
  const [storageInfo, setStorageInfo] = useState({ used: 0, max: 0, percent: 0 });
  const [isInitialized, setIsInitialized] = useState(false);
  const [lastSync, setLastSync] = useState(null);

  // Initialize offline storage
  useEffect(() => {
    const init = async () => {
      try {
        await storageManager.init();
        syncManager.init();
        
        // Load storage info
        const info = await storageManager.getStorageUsage();
        setStorageInfo(info);
        
        // Load last sync time
        const syncTime = await storageManager.getSyncMeta('lastSync');
        if (syncTime) setLastSync(syncTime);
        
        setIsInitialized(true);
      } catch (err) {
        console.error('Failed to initialize offline storage:', err);
      }
    };
    
    init();
    
    // Listen for online/offline events
    const handleOnline = () => {
      setIsOnline(true);
      syncManager.sync();
    };
    
    const handleOffline = () => {
      setIsOnline(false);
    };
    
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    
    // Listen for sync events
    const removeListener = syncManager.addListener((event, data) => {
      switch (event) {
        case 'syncing':
          setIsSyncing(true);
          break;
        case 'synced':
          setIsSyncing(false);
          setLastSync(Date.now());
          break;
        case 'online':
          setIsOnline(true);
          break;
        case 'offline':
          setIsOnline(false);
          setIsSyncing(false);
          break;
      }
    });
    
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      removeListener();
    };
  }, []);

  // Update storage info periodically
  useEffect(() => {
    if (!isInitialized) return;
    
    const updateStorage = async () => {
      const info = await storageManager.getStorageUsage();
      setStorageInfo(info);
    };
    
    updateStorage();
    const interval = setInterval(updateStorage, 30000);
    return () => clearInterval(interval);
  }, [isInitialized]);

  // Process user message and generate response
  const processMessage = useCallback(async (userMessage, options = {}) => {
    setIsLoading(true);
    setError(null);

    try {
      let response = '';
      let sources = [];

      const userMsg = { role: 'user', content: userMessage, timestamp: new Date().toISOString() };
      setConversationHistory(prev => [...prev, userMsg]);

      const isQuestion = userMessage.includes('?') || 
                         /^(what|how|why|when|where|who|which)/i.test(userMessage.trim());
      
      const needsLatestInfo = /news|latest|recent|2024|2025|update|current/i.test(userMessage);
      
      const isCommand = /^(open|launch|start|show|run|execute)/i.test(userMessage.trim());

      // Handle different message types
      if (isCommand) {
        response = `I can help you with that command. Please use the app launcher in the System tab.`;
      } else if (needsLatestInfo && isOnline) {
        // Web search for latest information
        const searchResults = await webScraper.search(userMessage, 3);
        if (searchResults.length > 0) {
          sources = searchResults;
          response = `Based on my web search:\n\n`;
          searchResults.forEach((result, i) => {
            response += `${i + 1}. ${result.title}\n   ${result.snippet}\n   Source: ${result.url}\n\n`;
          });
          
          // Cache search results
          for (const result of searchResults) {
            try {
              await storageManager.cacheWebContent(result.url, result.snippet, { 
                title: result.title, 
                type: 'search-result' 
              });
            } catch (e) {}
          }
          
          if (searchResults[0]?.url) {
            const scrapedContent = await webScraper.scrape(searchResults[0].url, 2000);
            if (scrapedContent) {
              response += `**More details from ${searchResults[0].title}:**\n${scrapedContent.substring(0, 1000)}...`;
            }
          }
        }
      } else if (isQuestion) {
        // First try local knowledge base
        const localResults = await storageManager.searchKnowledge(userMessage, 3);
        
        if (localResults.length > 0 && !isOnline) {
          // Use local results when offline
          response = `Found in local knowledge base:\n\n`;
          localResults.forEach((result, i) => {
            const data = typeof result.data === 'string' ? result.data : JSON.stringify(result.data);
            response += `${i + 1}. ${data.substring(0, 200)}...\n\n`;
          });
          sources = [{ url: 'local://knowledge', title: 'Local Knowledge Base' }];
        } else if (isOnline) {
          // Search web when online
          const searchResults = await webScraper.search(userMessage, 2);
          if (searchResults.length > 0) {
            sources = searchResults;
            response = `I found this information:\n\n${searchResults[0].snippet}\n\nSource: ${searchResults[0].url}`;
          }
        }
      }

      // If no response yet, try local AI
      if (!response && aiProvider !== 'web-only') {
        try {
          // Check Ollama first
          if (aiProvider === 'ollama') {
            const ollamaAvailable = await openSourceAI.checkOllamaHealth();
            if (ollamaAvailable) {
              const contextPrompt = `You are a helpful AI OS Assistant. Answer concisely.
                                     User: "${userMessage}"
                                     Previous context:
                                     ${conversationHistory.slice(-5).map(m => `${m.role}: ${m.content}`).join('\n')}`;
              response = await openSourceAI.generate(contextPrompt);
            }
          } else if (aiProvider === 'openai' && options.apiKey) {
            const openAIResponse = await fetch('https://api.openai.com/v1/chat/completions', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${options.apiKey}`
              },
              body: JSON.stringify({
                model: 'gpt-3.5-turbo',
                messages: [
                  { role: 'system', content: 'You are a helpful AI OS Assistant.' },
                  ...conversationHistory.map(m => ({ role: m.role, content: m.content })),
                  { role: 'user', content: userMessage }
                ],
                max_tokens: 300
              })
            });
            
            if (openAIResponse.ok) {
              const data = await openAIResponse.json();
              response = data.choices?.[0]?.message?.content || '';
            }
          }
        } catch (aiError) {
          console.error('AI generation failed:', aiError);
        }
      }

      // Final fallback - smart local response
      if (!response) {
        response = generateLocalResponse(userMessage, conversationHistory);
        
        // Store this Q&A for future offline use
        try {
          await storageManager.storeKnowledge(
            `qa_${Date.now()}`,
            { question: userMessage, answer: response },
            'conversation'
          );
        } catch (e) {}
      }

      const assistantMsg = { 
        role: 'assistant', 
        content: response, 
        timestamp: new Date().toISOString(),
        sources: sources.length > 0 ? sources : undefined
      };
      setConversationHistory(prev => [...prev, assistantMsg]);

      return { response, sources };
    } catch (err) {
      console.error('Message processing error:', err);
      setError(err.message);
      
      const fallback = generateLocalResponse(userMessage, conversationHistory);
      const assistantMsg = { role: 'assistant', content: fallback, timestamp: new Date().toISOString() };
      setConversationHistory(prev => [...prev, assistantMsg]);
      
      return { response: fallback, sources: [] };
    } finally {
      setIsLoading(false);
    }
  }, [conversationHistory, aiProvider, isOnline]);

  const clearHistory = useCallback(() => {
    setConversationHistory([]);
    setError(null);
  }, []);

  const setProvider = useCallback((provider) => {
    setAiProvider(provider);
    openSourceAI.setProvider(provider);
  }, []);

  // Force sync data
  const forceSync = useCallback(async () => {
    if (!isOnline) {
      setError('Cannot sync while offline');
      return;
    }
    await syncManager.sync();
    const info = await storageManager.getStorageUsage();
    setStorageInfo(info);
  }, [isOnline]);

  // Clear cached data
  const clearCache = useCallback(async () => {
    await storageManager.clearAll();
    webScraper.clearCache();
    const info = await storageManager.getStorageUsage();
    setStorageInfo(info);
  }, []);

  // Search local knowledge
  const searchLocal = useCallback(async (query) => {
    return storageManager.searchKnowledge(query, 10);
  }, []);

  // Store knowledge manually
  const storeKnowledge = useCallback(async (id, data, category) => {
    return storageManager.storeKnowledge(id, data, category);
  }, []);

  return {
    messages: conversationHistory,
    isLoading,
    error,
    isOnline,
    isSyncing,
    isInitialized,
    aiProvider,
    storageInfo,
    lastSync,
    processMessage,
    clearHistory,
    setProvider,
    forceSync,
    clearCache,
    searchLocal,
    storeKnowledge,
    searchWeb: (query) => webScraper.search(query),
    scrapeUrl: (url) => webScraper.scrape(url),
    checkOllamaHealth: () => openSourceAI.checkOllamaHealth()
  };
};

// ============================================
// Smart Local Response Generator
// ============================================

function generateLocalResponse(userMessage, history) {
  const lower = userMessage.toLowerCase();
  
  if (/^(hi|hello|hey|namaste|vanakkam|namaskar|asalam|walekum)/i.test(lower)) {
    const greetings = [
      "Hello! How can I help you today?",
      "Hi there! What can I assist you with?",
      "Namaste! I'm here to help.",
      "Hey! How may I assist you today?"
    ];
    return greetings[Math.floor(Math.random() * greetings.length)];
  }

  if (/system|computer|specs|cpu|ram|memory/i.test(lower)) {
    return "I can show you system information! Click the 'System' tab to see your computer's specs.";
  }

  if (/time|date|day/i.test(lower)) {
    const now = new Date();
    return `Current time: ${now.toLocaleTimeString()}\nDate: ${now.toLocaleDateString()}\nDay: ${now.toLocaleDateString('en-US', { weekday: 'long' })}`;
  }

  if (/remind|alarm|todo/i.test(lower)) {
    return "Go to the System tab and use the Reminders section to add reminders.";
  }

  if (/open|launch|app/i.test(lower)) {
    return "Use the Quick Apps section in the System tab to launch applications.";
  }

  if (/voice|speech|mic/i.test(lower)) {
    return "Click the 'Voice' tab to use voice-to-text or text-to-voice capabilities.";
  }

  if (/language|hindi|tamil/i.test(lower)) {
    return "This app supports 8 Indian languages! Use the language selector to switch.";
  }

  if (/help|assist/i.test(lower)) {
    return `I can help you with:
• Answering questions (try asking about any topic!)
• System information (click System tab)
• Voice input/output (click Voice tab)
• Setting reminders
• Opening applications

I'm working offline too!`;
  }

  return "I'm here to help! Ask me anything, use voice input, or check system info.";
}

export default useCustomAI;