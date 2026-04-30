# AI OS Assistant

A multi-language desktop AI assistant built with Electron, React, and Vite.

## Features

### 🤖 Custom AI Engine with Offline Support
- **Web Scraping**: Real-time web search using DuckDuckGo
- **Open Source AI**: Integration with Ollama (local models like Llama2, Mistral)
- **50 GB Local Storage**: Compressed data storage (~500 GB uncompressed capacity)
- **Automatic Sync**: Syncs with cloud when online, serves cached data when offline
- **Smart Learning**: Learns from usage and improves offline responses

### 🌐 Multi-Language Support
- **8 Indian Languages**: English, Hindi, Marathi, Tamil, Telugu, Kannada, Punjabi, Urdu
- **Auto-Detection**: Automatically detects language from speech/text
- **RTL Support**: Proper Urdu support

### 🎤 Voice I/O
- **Voice-to-Text**: Speech recognition in all 8 languages
- **Text-to-Speech**: Convert text to speech in your language
- **Auto Language Detection**: Switch languages automatically based on speech

### 📦 Offline Storage System
- **50 GB Storage**: Compressed local data storage
- **10x Compression**: Store ~500 GB worth of data
- **Automatic Sync**: Syncs automatically when connected to internet
- **Priority Sync**: Most frequently used data syncs first
- **Offline Mode**: Full functionality without internet connection

### 📊 System Features
- Real-time clock and date display
- System info (CPU, memory, uptime)
- Reminder management
- Quick app launcher
- File browser

### ⚙️ AI Provider Options
1. **Web Search + Smart AI** (Recommended) - Real-time scraping + intelligent responses
2. **Ollama (Local)** - Run open-source models locally (Llama2, Mistral, etc.)
3. **OpenAI** - Use GPT-4/GPT-3.5 Turbo with API key

## Tech Stack

- **Framework**: Electron 33
- **Frontend**: React 18, Vite 6
- **Styling**: Tailwind CSS 3.4
- **State Management**: Zustand 5
- **Internationalization**: i18next, react-i18next
- **Storage**: IndexedDB for offline data
- **Build Tool**: electron-builder

## Getting Started

### Prerequisites

- Node.js 18+
- npm 8+

### Installation

```bash
# Install dependencies
npm install

# Run in development mode
npm run dev

# Build for production
npm run build
```

## Project Structure

```
ai-os-assistant/
├── electron/
│   ├── main.js           # Main process
│   └── preload.js        # IPC bridge
├── src/
│   ├── components/       # React UI components
│   │   ├── ChatInterface.jsx
│   │   ├── VoiceIO.jsx
│   │   ├── SystemInfo.jsx
│   │   ├── SettingsPanel.jsx
│   │   └── LanguageSelector.jsx
│   ├── hooks/            # Custom hooks
│   │   ├── useVoiceInput.js      # Voice recognition with auto-detect
│   │   ├── useVoiceOutput.js      # Text-to-speech
│   │   ├── useCustomAI.js        # AI with web scraping + offline
│   │   ├── useOfflineAI.js       # Local storage management
│   │   └── useAIChat.js
│   ├── services/
│   │   └── i18n.js        # i18n configuration
│   └── locales/          # Translation files (8 languages)
├── dist/                  # Frontend build
├── dist-electron/         # Electron build
└── public/               # Static assets
```

## How Offline Mode Works

1. **When Online**:
   - App connects to internet
   - Downloads and caches web content, knowledge base, and frequently used data
   - Stores in compressed format (10x more storage capacity)
   - Syncs every 30 minutes automatically

2. **When Offline**:
   - App switches to offline mode
   - Serves responses from local knowledge base
   - Uses cached web content
   - Smart fallback system handles any queries

3. **Data Compression**:
   - 50 GB physical storage ≈ 500 GB compressed
   - Automatic compression of downloaded data
   - Efficient storage management with LRU cache

## Usage

### Chat
- Type messages in any language
- AI automatically detects and responds appropriately
- Web search provides up-to-date information when online
- Offline responses from local knowledge base

### Voice
- Click microphone to start voice input
- Toggle "Auto-detect" for automatic language switching
- Use text-to-voice mode for TTS

### Storage (Settings)
- View 50 GB storage usage
- Monitor sync status
- Manually trigger sync
- Clear cached data if needed

### Settings (Alt+S)
- Configure AI provider (Web Scraping, Ollama, OpenAI)
- Set voice language preferences
- Toggle auto-detect features
- Monitor storage and sync status

## AI Engine Details

### Web Scraping Mode
- Searches DuckDuckGo for relevant results
- Extracts content from top sources
- Provides citations with links
- Works offline with smart fallback

### Ollama Integration
- Connect to local Ollama server (default: localhost:11434)
- Supports open-source models: Llama2, Mistral, Phi, etc.
- No API key required
- Runs completely offline

### Offline Storage
- IndexedDB-based storage system
- Automatic sync when online
- Priority-based caching (most used first)
- Up to 50 GB compressed storage

## Keyboard Shortcuts

- `Alt+S` - Open Settings
- `Alt+V` - Toggle Voice Mode

## Supported Languages

| Language | Code | Native Script |
|----------|------|---------------|
| English | en-US | English |
| Hindi | hi-IN | हिंदी |
| Marathi | mr-IN | मराठी |
| Tamil | ta-IN | தமிழ் |
| Telugu | te-IN | తెలుగు |
| Kannada | kn-IN | ಕನ್ನಡ |
| Punjabi | pa-IN | ਪੰਜਾਬੀ |
| Urdu | ur-PK | اردو |

## Build Output

- **Frontend**: ~294KB JS + ~26KB CSS
- **Gzipped**: ~88KB + ~5KB
- **Electron Main**: ~4.6KB

## License

MIT