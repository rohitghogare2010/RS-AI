import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';

const SystemInfo = () => {
  const { t } = useTranslation();
  const [systemInfo, setSystemInfo] = useState(null);
  const [memory, setMemory] = useState(null);
  const [uptime, setUptime] = useState(0);
  const [time, setTime] = useState(new Date());
  const [weather, setWeather] = useState(null);
  const [reminders, setReminders] = useState([]);
  const [newReminder, setNewReminder] = useState('');

  useEffect(() => {
    loadSystemInfo();
    const timer = setInterval(() => setTime(new Date()), 1000);
    const uptimeTimer = setInterval(loadUptime, 1000);
    return () => {
      clearInterval(timer);
      clearInterval(uptimeTimer);
    };
  }, []);

  useEffect(() => {
    loadReminders();
  }, []);

  const loadSystemInfo = async () => {
    try {
      if (window.electronAPI) {
        const info = await window.electronAPI.getSystemInfo();
        setSystemInfo(info);
        const mem = await window.electronAPI.getMemory();
        setMemory(mem);
      }
    } catch (error) {
      console.error('Failed to load system info:', error);
    }
  };

  const loadUptime = async () => {
    try {
      if (window.electronAPI) {
        const up = await window.electronAPI.getUptime();
        setUptime(up);
      }
    } catch (error) {
      console.error('Failed to load uptime:', error);
    }
  };

  const loadReminders = async () => {
    try {
      if (window.electronAPI) {
        const saved = await window.electronAPI.getSetting('reminders');
        if (saved) {
          setReminders(JSON.parse(saved));
        }
      }
    } catch (error) {
      console.error('Failed to load reminders:', error);
    }
  };

  const addReminder = async () => {
    if (!newReminder.trim()) return;
    const reminder = {
      id: Date.now(),
      text: newReminder,
      completed: false,
      createdAt: new Date().toISOString()
    };
    const updated = [...reminders, reminder];
    setReminders(updated);
    if (window.electronAPI) {
      await window.electronAPI.setSetting('reminders', JSON.stringify(updated));
    }
    setNewReminder('');
  };

  const toggleReminder = async (id) => {
    const updated = reminders.map(r =>
      r.id === id ? { ...r, completed: !r.completed } : r
    );
    setReminders(updated);
    if (window.electronAPI) {
      await window.electronAPI.setSetting('reminders', JSON.stringify(updated));
    }
  };

  const deleteReminder = async (id) => {
    const updated = reminders.filter(r => r.id !== id);
    setReminders(updated);
    if (window.electronAPI) {
      await window.electronAPI.setSetting('reminders', JSON.stringify(updated));
    }
  };

  const formatUptime = (seconds) => {
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    return `${days}d ${hours}h ${mins}m`;
  };

  const formatBytes = (bytes) => {
    const gb = bytes / (1024 * 1024 * 1024);
    return `${gb.toFixed(1)} GB`;
  };

  const getDayName = (date) => {
    return date.toLocaleDateString('en-US', { weekday: 'long' });
  };

  return (
    <div className="h-full overflow-y-auto space-y-4">
      {/* Time & Date */}
      <div className="glass-effect rounded-2xl p-6">
        <div className="text-center">
          <div className="text-6xl font-light text-white mb-2">
            {time.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
          </div>
          <div className="text-lg text-slate-400">
            {getDayName(time)}, {time.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
          </div>
        </div>
      </div>

      {/* System Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* CPU */}
        <div className="glass-effect rounded-xl p-4">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-lg bg-blue-600/20 flex items-center justify-center">
              <span className="text-xl">🖥️</span>
            </div>
            <div>
              <p className="text-xs text-slate-400">CPU</p>
              <p className="text-lg font-semibold text-white">
                {systemInfo?.cpus?.[0]?.model?.split(' ').slice(0, 4).join(' ') || 'Loading...'}
              </p>
            </div>
          </div>
          <div className="text-xs text-slate-400">
            {systemInfo?.cpus?.length || 0} Cores
          </div>
        </div>

        {/* Memory */}
        <div className="glass-effect rounded-xl p-4">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-600/20 flex items-center justify-center">
              <span className="text-xl">💾</span>
            </div>
            <div>
              <p className="text-xs text-slate-400">Memory</p>
              <p className="text-lg font-semibold text-white">
                {memory ? `${(memory.used / 1024 / 1024 / 1024).toFixed(1)} / ${(memory.total / 1024 / 1024 / 1024).toFixed(1)} GB` : 'Loading...'}
              </p>
            </div>
          </div>
          {memory && (
            <div className="w-full h-2 bg-slate-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                style={{ width: `${memory.usagePercent}%` }}
              />
            </div>
          )}
        </div>

        {/* Uptime */}
        <div className="glass-effect rounded-xl p-4">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-lg bg-purple-600/20 flex items-center justify-center">
              <span className="text-xl">⏱️</span>
            </div>
            <div>
              <p className="text-xs text-slate-400">Uptime</p>
              <p className="text-lg font-semibold text-white">
                {formatUptime(uptime)}
              </p>
            </div>
          </div>
          <div className="text-xs text-slate-400">
            {systemInfo?.hostname || 'System'}
          </div>
        </div>

        {/* Platform */}
        <div className="glass-effect rounded-xl p-4">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-lg bg-amber-600/20 flex items-center justify-center">
              <span className="text-xl">🪟</span>
            </div>
            <div>
              <p className="text-xs text-slate-400">Platform</p>
              <p className="text-lg font-semibold text-white">
                {systemInfo?.type || 'Loading...'} {systemInfo?.arch || ''}
              </p>
            </div>
          </div>
          <div className="text-xs text-slate-400">
            {systemInfo?.release || ''}
          </div>
        </div>
      </div>

      {/* Quick Apps */}
      <div className="glass-effect rounded-2xl p-6">
        <h3 className="text-lg font-semibold text-white mb-4">🚀 {t('system.apps')}</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { name: 'Calculator', icon: '🧮' },
            { name: 'Notepad', icon: '📝' },
            { name: 'File Explorer', icon: '📁' },
            { name: 'Settings', icon: '⚙️' }
          ].map((app) => (
            <button
              key={app.name}
              onClick={async () => {
                if (window.electronAPI) {
                  await window.electronAPI.launchApp(app.name);
                }
              }}
              className="flex items-center gap-2 bg-slate-800/50 hover:bg-slate-700/50 rounded-xl px-4 py-3 transition-all"
            >
              <span className="text-2xl">{app.icon}</span>
              <span className="text-white">{app.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Reminders */}
      <div className="glass-effect rounded-2xl p-6">
        <h3 className="text-lg font-semibold text-white mb-4">⏰ {t('system.reminders')}</h3>
        <div className="flex gap-3 mb-4">
          <input
            type="text"
            value={newReminder}
            onChange={(e) => setNewReminder(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addReminder()}
            placeholder={t('system.addReminder')}
            className="flex-1 bg-slate-800/50 border border-slate-700 rounded-xl px-4 py-2 text-white placeholder-slate-400 focus:outline-none focus:border-blue-500"
          />
          <button
            onClick={addReminder}
            className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium transition-all"
          >
            ➕ {t('system.add')}
          </button>
        </div>
        <div className="space-y-2">
          {reminders.length === 0 ? (
            <p className="text-slate-400 text-center py-4">{t('system.noReminders')}</p>
          ) : (
            reminders.map((reminder) => (
              <div
                key={reminder.id}
                className="flex items-center gap-3 bg-slate-800/30 rounded-xl px-4 py-3"
              >
                <button
                  onClick={() => toggleReminder(reminder.id)}
                  className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${
                    reminder.completed
                      ? 'bg-emerald-500 border-emerald-500'
                      : 'border-slate-500'
                  }`}
                >
                  {reminder.completed && <span className="text-xs">✓</span>}
                </button>
                <span className={`flex-1 ${reminder.completed ? 'text-slate-500 line-through' : 'text-white'}`}>
                  {reminder.text}
                </span>
                <button
                  onClick={() => deleteReminder(reminder.id)}
                  className="text-slate-400 hover:text-red-400 transition-all"
                >
                  🗑️
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default SystemInfo;