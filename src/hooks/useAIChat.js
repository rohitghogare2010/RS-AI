import { useState, useCallback, useEffect } from 'react';

const useAIChat = () => {
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [apiKey, setApiKey] = useState('');

  useEffect(() => {
    loadApiKey();
  }, []);

  const loadApiKey = async () => {
    try {
      if (window.electronAPI) {
        const key = await window.electronAPI.getSetting('apiKey');
        if (key) {
          setApiKey(key);
        }
      }
    } catch (err) {
      console.error('Failed to load API key:', err);
    }
  };

  const sendMessage = useCallback(async (content, language = 'en') => {
    if (!content.trim()) return;
    
    // Add user message
    const userMessage = {
      role: 'user',
      content,
      timestamp: new Date().toISOString()
    };
    
    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);
    setError(null);

    try {
      // Build conversation history for context
      const conversationHistory = messages.map(m => ({
        role: m.role,
        content: m.content
      }));

      // Add current message
      conversationHistory.push({ role: 'user', content });

      // Make API call
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: 'gpt-3.5-turbo',
          messages: [
            {
              role: 'system',
              content: `You are an AI OS Assistant. You help users with their daily tasks. 
                       Respond in the user's language (${language}).
                       Keep responses concise and helpful. Focus on OS-related tasks, 
                       general questions, and productivity assistance.`
            },
            ...conversationHistory
          ],
          max_tokens: 500,
          temperature: 0.7
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error?.message || `API Error: ${response.status}`);
      }

      const data = await response.json();
      
      if (data.choices && data.choices[0]) {
        const assistantMessage = {
          role: 'assistant',
          content: data.choices[0].message.content,
          timestamp: new Date().toISOString()
        };
        
        setMessages(prev => [...prev, assistantMessage]);
      }
    } catch (err) {
      console.error('AI Chat Error:', err);
      setError(err.message || 'Failed to get AI response');
      
      // Add error message to chat
      const errorMessage = {
        role: 'assistant',
        content: `⚠️ ${err.message}. Please check your API key in settings.`,
        timestamp: new Date().toISOString()
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  }, [apiKey, messages]);

  const clearHistory = useCallback(() => {
    setMessages([]);
    setError(null);
  }, []);

  const updateApiKey = useCallback((key) => {
    setApiKey(key);
    if (window.electronAPI) {
      window.electronAPI.setSetting('apiKey', key);
    }
  }, []);

  return {
    messages,
    isLoading,
    error,
    apiKey,
    sendMessage,
    clearHistory,
    updateApiKey
  };
};

export default useAIChat;