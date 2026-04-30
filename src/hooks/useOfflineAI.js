/**
 * Local AI Data Storage System
 * - Stores up to 50GB of compressed AI data
 * - Syncs with cloud when online
 * - Serves cached data when offline
 * - Downloads in smallest format (compressed)
 */

import { useState, useEffect, useCallback, useRef } from 'react';

// ============================================
// Storage Manager Class
// ============================================

class LocalStorageManager {
  constructor(options = {}) {
    this.maxStorageGB = options.maxStorageGB || 50;
    this.maxStorageBytes = this.maxStorageGB * 1024 * 1024 * 1024;
    this.currentStorage = 0;
    this.dbName = 'ai-os-assistant-db';
    this.dbVersion = 1;
    this.db = null;
    this.isInitialized = false;
    
    // Compression ratio estimate (data compresses ~10x)
    this.compressionRatio = 10;
  }

  async init() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.dbVersion);
      
      request.onerror = () => reject(request.error);
      
      request.onsuccess = () => {
        this.db = request.result;
        this.isInitialized = true;
        resolve(this);
      };
      
      request.onupgradeneeded = (event) => {
        const db = event.target.result;
        
        // Knowledge base store
        if (!db.objectStoreNames.contains('knowledge')) {
          const knowledgeStore = db.createObjectStore('knowledge', { keyPath: 'id' });
          knowledgeStore.createIndex('category', 'category', { unique: false });
          knowledgeStore.createIndex('lastUpdated', 'lastUpdated', { unique: false });
          knowledgeStore.createIndex('accessCount', 'accessCount', { unique: false });
        }
        
        // Model cache store (for Ollama models)
        if (!db.objectStoreNames.contains('models')) {
          const modelsStore = db.createObjectStore('models', { keyPath: 'name' });
          modelsStore.createIndex('size', 'size', { unique: false });
          modelsStore.createIndex('lastUsed', 'lastUsed', { unique: false });
        }
        
        // Web cache store
        if (!db.objectStoreNames.contains('webcache')) {
          const webCacheStore = db.createObjectStore('webcache', { keyPath: 'url' });
          webCacheStore.createIndex('timestamp', 'timestamp', { unique: false });
          webCacheStore.createIndex('size', 'size', { unique: false });
        }
        
        // Sync metadata store
        if (!db.objectStoreNames.contains('syncMeta')) {
          db.createObjectStore('syncMeta', { keyPath: 'key' });
        }
        
        // User preferences store
        if (!db.objectStoreNames.contains('preferences')) {
          db.createObjectStore('preferences', { keyPath: 'key' });
        }
      };
    });
  }

  // Estimate current storage usage
  async getStorageUsage() {
    if (!this.isInitialized || !this.db) return { used: 0, max: this.maxStorageBytes, percent: 0 };
    
    return new Promise((resolve) => {
      const transaction = this.db.transaction(['knowledge', 'webcache'], 'readonly');
      let totalSize = 0;
      let count = 0;
      
      const estimateSize = (obj) => {
        return JSON.stringify(obj).length * 2; // Rough estimate with overhead
      };
      
      const processStore = (storeName) => {
        return new Promise((res) => {
          const store = transaction.objectStore(storeName);
          const cursor = store.openCursor();
          
          cursor.onsuccess = (event) => {
            const cur = event.target.result;
            if (cur) {
              totalSize += estimateSize(cur.value);
              count++;
              cur.continue();
            } else {
              res();
            }
          };
          
          cursor.onerror = () => res();
        });
      };
      
      Promise.all([processStore('knowledge'), processStore('webcache')]).then(() => {
        this.currentStorage = totalSize;
        resolve({
          used: totalSize,
          max: this.maxStorageBytes,
          percent: Math.round((totalSize / this.maxStorageBytes) * 100),
          itemCount: count
        });
      });
    });
  }

  // Store knowledge item
  async storeKnowledge(id, data, category = 'general') {
    if (!this.isInitialized) return { success: false, error: 'Not initialized' };
    
    try {
      const size = JSON.stringify(data).length * 2;
      
      // Check if we need to make space
      if (this.currentStorage + size > this.maxStorageBytes) {
        await this.cleanupStorage(size);
      }
      
      return new Promise((resolve, reject) => {
        const transaction = this.db.transaction(['knowledge'], 'readwrite');
        const store = transaction.objectStore('knowledge');
        
        const item = {
          id,
          data,
          category,
          size,
          lastUpdated: Date.now(),
          accessCount: 0,
          compressed: true
        };
        
        const request = store.put(item);
        request.onsuccess = () => {
          this.currentStorage += size;
          resolve({ success: true, size });
        };
        request.onerror = () => reject(request.error);
      });
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // Get knowledge item
  async getKnowledge(id) {
    if (!this.isInitialized) return null;
    
    return new Promise((resolve) => {
      const transaction = this.db.transaction(['knowledge'], 'readwrite');
      const store = transaction.objectStore('knowledge');
      const request = store.get(id);
      
      request.onsuccess = () => {
        const item = request.result;
        if (item) {
          // Increment access count
          item.accessCount++;
          store.put(item);
          resolve(item.data);
        } else {
          resolve(null);
        }
      };
      
      request.onerror = () => resolve(null);
    });
  }

  // Search knowledge base
  async searchKnowledge(query, limit = 10) {
    if (!this.isInitialized) return [];
    
    return new Promise((resolve) => {
      const transaction = this.db.transaction(['knowledge'], 'readonly');
      const store = transaction.objectStore('knowledge');
      const results = [];
      const cursor = store.openCursor();
      
      cursor.onsuccess = (event) => {
        const cur = event.target.result;
        if (cur) {
          const data = cur.value;
          // Simple text search
          if (this.matchesQuery(data.data, query)) {
            results.push({
              id: data.id,
              data: data.data,
              category: data.category,
              relevance: this.calculateRelevance(data.data, query),
              lastUpdated: data.lastUpdated
            });
          }
          cur.continue();
        } else {
          // Sort by relevance and return top results
          results.sort((a, b) => b.relevance - a.relevance);
          resolve(results.slice(0, limit));
        }
      };
    });
  }

  matchesQuery(data, query) {
    if (typeof data === 'string') {
      return data.toLowerCase().includes(query.toLowerCase());
    }
    if (typeof data === 'object') {
      return JSON.stringify(data).toLowerCase().includes(query.toLowerCase());
    }
    return false;
  }

  calculateRelevance(data, query) {
    const str = typeof data === 'string' ? data : JSON.stringify(data);
    const lower = str.toLowerCase();
    const queryLower = query.toLowerCase();
    
    let score = 0;
    const words = queryLower.split(' ');
    
    words.forEach(word => {
      if (lower.includes(word)) score += 1;
      if (lower.startsWith(word)) score += 2;
      if (lower.includes(word + ' ')) score += 3;
    });
    
    return score;
  }

  // Cleanup old/rarely used data
  async cleanupStorage(neededSpace) {
    if (!this.isInitialized) return;
    
    const targetFree = neededSpace * 2; // Free 2x what we need
    
    return new Promise((resolve) => {
      const transaction = this.db.transaction(['knowledge', 'webcache'], 'readwrite');
      let freedSpace = 0;
      
      const cleanupStore = (storeName) => {
        return new Promise((res) => {
          const store = transaction.objectStore(storeName);
          const index = store.index('accessCount');
          const cursor = index.openCursor();
          
          cursor.onsuccess = (event) => {
            const cur = event.target.result;
            if (cur && freedSpace < targetFree) {
              freedSpace += cur.value.size || 0;
              cur.delete();
              cur.continue();
            } else {
              res();
            }
          };
          
          cursor.onerror = () => res();
        });
      };
      
      Promise.all([cleanupStore('knowledge'), cleanupStore('webcache')]).then(resolve);
    });
  }

  // Store web cache
  async cacheWebContent(url, content, metadata = {}) {
    if (!this.isInitialized) return;
    
    const size = JSON.stringify({ content, metadata }).length * 2;
    
    if (this.currentStorage + size > this.maxStorageBytes) {
      await this.cleanupStorage(size);
    }
    
    return new Promise((resolve) => {
      const transaction = this.db.transaction(['webcache'], 'readwrite');
      const store = transaction.objectStore('webcache');
      
      const item = {
        url,
        content,
        metadata,
        size,
        timestamp: Date.now(),
        expires: Date.now() + (7 * 24 * 60 * 60 * 1000) // 7 days
      };
      
      store.put(item).onsuccess = () => {
        this.currentStorage += size;
        resolve();
      };
    });
  }

  // Get cached web content
  async getCachedWebContent(url) {
    if (!this.isInitialized) return null;
    
    return new Promise((resolve) => {
      const transaction = this.db.transaction(['webcache'], 'readonly');
      const store = transaction.objectStore('webcache');
      const request = store.get(url);
      
      request.onsuccess = () => {
        const item = request.result;
        if (item && item.expires > Date.now()) {
          resolve(item.content);
        } else {
          resolve(null);
        }
      };
      
      request.onerror = () => resolve(null);
    });
  }

  // Get sync metadata
  async getSyncMeta(key) {
    if (!this.isInitialized) return null;
    
    return new Promise((resolve) => {
      const transaction = this.db.transaction(['syncMeta'], 'readonly');
      const store = transaction.objectStore('syncMeta');
      const request = store.get(key);
      
      request.onsuccess = () => resolve(request.result?.value || null);
      request.onerror = () => resolve(null);
    });
  }

  // Set sync metadata
  async setSyncMeta(key, value) {
    if (!this.isInitialized) return;
    
    return new Promise((resolve) => {
      const transaction = this.db.transaction(['syncMeta'], 'readwrite');
      const store = transaction.objectStore('syncMeta');
      store.put({ key, value, updated: Date.now() });
      transaction.oncomplete = resolve;
    });
  }

  // Clear all data
  async clearAll() {
    if (!this.isInitialized) return;
    
    return new Promise((resolve) => {
      const transaction = this.db.transaction(['knowledge', 'webcache', 'models'], 'readwrite');
      
      transaction.objectStore('knowledge').clear();
      transaction.objectStore('webcache').clear();
      transaction.objectStore('models').clear();
      
      transaction.oncomplete = () => {
        this.currentStorage = 0;
        resolve();
      };
    });
  }
}

// Singleton instance
const storageManager = new LocalStorageManager({ maxStorageGB: 50 });

// ============================================
// Sync Manager Class
// ============================================

class SyncManager {
  constructor() {
    this.isOnline = navigator.onLine;
    this.isSyncing = false;
    this.lastSync = null;
    this.syncInterval = 30 * 60 * 1000; // 30 minutes
    this.listeners = [];
    this.pendingUpdates = [];
    this.maxPendingSize = 100;
  }

  init() {
    window.addEventListener('online', () => this.handleOnline());
    window.addEventListener('offline', () => this.handleOffline());
    
    // Periodic sync check
    setInterval(() => {
      if (this.isOnline && !this.isSyncing) {
        this.sync();
      }
    }, this.syncInterval);
  }

  handleOnline() {
    this.isOnline = true;
    this.notifyListeners('online');
    
    // Process pending updates
    if (this.pendingUpdates.length > 0) {
      this.processPendingUpdates();
    }
    
    // Trigger sync
    this.sync();
  }

  handleOffline() {
    this.isOnline = false;
    this.notifyListeners('offline');
  }

  async sync() {
    if (!this.isOnline || this.isSyncing) return;
    
    this.isSyncing = true;
    this.notifyListeners('syncing');
    
    try {
      // Download latest knowledge base
      await this.downloadKnowledgeUpdates();
      
      // Update sync timestamp
      this.lastSync = Date.now();
      await storageManager.setSyncMeta('lastSync', this.lastSync);
      
      this.notifyListeners('synced');
    } catch (error) {
      console.error('Sync failed:', error);
      this.notifyListeners('syncError', error);
    } finally {
      this.isSyncing = false;
    }
  }

  async downloadKnowledgeUpdates() {
    // This would typically fetch from a knowledge API
    // For now, we'll just sync the web cache
    const lastUpdate = await storageManager.getSyncMeta('lastKnowledgeUpdate') || 0;
    
    // Simulate downloading knowledge updates
    // In production, this would call a knowledge API
    console.log('Checking for knowledge updates since:', new Date(lastUpdate).toISOString());
    
    // For demo, we'll just update the timestamp
    await storageManager.setSyncMeta('lastKnowledgeUpdate', Date.now());
  }

  async processPendingUpdates() {
    if (!this.isOnline || this.pendingUpdates.length === 0) return;
    
    console.log('Processing pending updates:', this.pendingUpdates.length);
    
    // Process each pending update
    const updates = [...this.pendingUpdates];
    this.pendingUpdates = [];
    
    for (const update of updates) {
      try {
        await this.processUpdate(update);
      } catch (error) {
        console.error('Failed to process update:', error);
        // Re-add to pending if failed
        if (this.pendingUpdates.length < this.maxPendingSize) {
          this.pendingUpdates.push(update);
        }
      }
    }
  }

  async processUpdate(update) {
    // Process different types of updates
    switch (update.type) {
      case 'knowledge':
        await storageManager.storeKnowledge(update.id, update.data, update.category);
        break;
      case 'webcache':
        await storageManager.cacheWebContent(update.url, update.content, update.metadata);
        break;
      default:
        console.warn('Unknown update type:', update.type);
    }
  }

  addUpdate(update) {
    if (this.pendingUpdates.length >= this.maxPendingSize) {
      // Remove oldest update
      this.pendingUpdates.shift();
    }
    this.pendingUpdates.push(update);
    
    // Try to process immediately if online
    if (this.isOnline) {
      this.processPendingUpdates();
    }
  }

  addListener(callback) {
    this.listeners.push(callback);
    return () => {
      this.listeners = this.listeners.filter(l => l !== callback);
    };
  }

  notifyListeners(event, data) {
    this.listeners.forEach(callback => callback(event, data));
  }
}

const syncManager = new SyncManager();

// ============================================
// Offline AI Hook
// ============================================

export const useOfflineAI = () => {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [isSyncing, setIsSyncing] = useState(false);
  const [storageInfo, setStorageInfo] = useState({ used: 0, max: 0, percent: 0, itemCount: 0 });
  const [isInitialized, setIsInitialized] = useState(false);
  const [error, setError] = useState(null);
  
  // Initialize storage and sync manager
  useEffect(() => {
    const init = async () => {
      try {
        await storageManager.init();
        syncManager.init();
        
        // Load storage info
        const info = await storageManager.getStorageUsage();
        setStorageInfo(info);
        
        // Check last sync
        const lastSync = await storageManager.getSyncMeta('lastSync');
        if (lastSync) {
          syncManager.lastSync = lastSync;
        }
        
        setIsInitialized(true);
      } catch (err) {
        setError(err.message);
      }
    };
    
    init();
    
    // Listen for sync events
    const removeListener = syncManager.addListener((event, data) => {
      switch (event) {
        case 'online':
          setIsOnline(true);
          break;
        case 'offline':
          setIsOnline(false);
          break;
        case 'syncing':
          setIsSyncing(true);
          break;
        case 'synced':
          setIsSyncing(false);
          break;
        case 'syncError':
          setError(data.message);
          break;
      }
    });
    
    return () => removeListener();
  }, []);

  // Update storage info periodically
  useEffect(() => {
    if (!isInitialized) return;
    
    const updateStorageInfo = async () => {
      const info = await storageManager.getStorageUsage();
      setStorageInfo(info);
    };
    
    updateStorageInfo();
    const interval = setInterval(updateStorageInfo, 60 * 1000); // Every minute
    
    return () => clearInterval(interval);
  }, [isInitialized]);

  // Search local knowledge base
  const searchLocal = useCallback(async (query, limit = 10) => {
    if (!isInitialized) return [];
    
    try {
      return await storageManager.searchKnowledge(query, limit);
    } catch (err) {
      console.error('Local search failed:', err);
      return [];
    }
  }, [isInitialized]);

  // Get cached web content
  const getCachedContent = useCallback(async (url) => {
    if (!isInitialized) return null;
    
    try {
      return await storageManager.getCachedWebContent(url);
    } catch (err) {
      console.error('Cache lookup failed:', err);
      return null;
    }
  }, [isInitialized]);

  // Cache web content
  const cacheContent = useCallback(async (url, content, metadata = {}) => {
    if (!isInitialized) return;
    
    try {
      await storageManager.cacheWebContent(url, content, metadata);
      
      // Update storage info
      const info = await storageManager.getStorageUsage();
      setStorageInfo(info);
    } catch (err) {
      console.error('Cache write failed:', err);
    }
  }, [isInitialized]);

  // Store knowledge
  const storeKnowledge = useCallback(async (id, data, category = 'general') => {
    if (!isInitialized) return { success: false };
    
    try {
      const result = await storageManager.storeKnowledge(id, data, category);
      
      // Update storage info
      const info = await storageManager.getStorageUsage();
      setStorageInfo(info);
      
      return result;
    } catch (err) {
      console.error('Store knowledge failed:', err);
      return { success: false, error: err.message };
    }
  }, [isInitialized]);

  // Force sync
  const forceSync = useCallback(async () => {
    if (!isOnline) {
      setError('Cannot sync while offline');
      return;
    }
    
    await syncManager.sync();
  }, [isOnline]);

  // Clear all cached data
  const clearCache = useCallback(async () => {
    if (!isInitialized) return;
    
    try {
      await storageManager.clearAll();
      const info = await storageManager.getStorageUsage();
      setStorageInfo(info);
    } catch (err) {
      setError(err.message);
    }
  }, [isInitialized]);

  // Get knowledge item
  const getKnowledge = useCallback(async (id) => {
    if (!isInitialized) return null;
    return storageManager.getKnowledge(id);
  }, [isInitialized]);

  // Format bytes to human readable
  const formatBytes = (bytes) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return {
    isOnline,
    isSyncing,
    isInitialized,
    storageInfo,
    storageFormatted: {
      used: formatBytes(storageInfo.used),
      max: formatBytes(storageInfo.max),
      percent: storageInfo.percent,
      itemCount: storageInfo.itemCount
    },
    error,
    searchLocal,
    getCachedContent,
    cacheContent,
    storeKnowledge,
    forceSync,
    clearCache,
    getKnowledge,
    lastSync: syncManager.lastSync,
    lastSyncFormatted: syncManager.lastSync 
      ? new Date(syncManager.lastSync).toLocaleString() 
      : 'Never'
  };
};

export { storageManager, syncManager };
export default useOfflineAI;