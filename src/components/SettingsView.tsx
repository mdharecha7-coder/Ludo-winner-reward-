import React from 'react';
import {
  Accessibility,
  Bell,
  Globe,
  HelpCircle,
  Moon,
  Server,
  Shield,
  Sun,
  Volume2,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import type { UserSettings } from '../types/game';

interface SettingsViewProps {
  settings: UserSettings;
  connectionState: 'connecting' | 'connected' | 'disconnected';
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  onResetLocalData: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  connectionState,
  onUpdateSettings,
  onResetLocalData,
}) => {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div>
        <h1 className="font-display font-extrabold text-3xl text-white dark:text-white text-slate-900">
          Settings & Fair-Play Configuration
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Configure audio, haptic feedback, accessibility, privacy, and view live multiplayer server details.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Audio & Haptics */}
        <section className="rounded-2xl bg-[#101A36] border border-slate-800 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-lg text-white flex items-center gap-2">
              <Volume2 className="w-5 h-5 text-blue-400" />
              Sound & Music
            </h2>
            <button
              type="button"
              onClick={() => soundEngine.play('six_roll')}
              className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-blue-300 font-semibold cursor-pointer"
            >
              Test Audio
            </button>
          </div>

          <div className="space-y-3 text-xs">
            <label className="block space-y-1">
              <div className="flex justify-between text-slate-300">
                <span>Master Volume</span>
                <span className="font-mono-num">{Math.round(settings.masterVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.masterVolume}
                onChange={(e) => onUpdateSettings({ masterVolume: Number(e.target.value) })}
                className="w-full accent-blue-500"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex justify-between text-slate-300">
                <span>Background Music</span>
                <span className="font-mono-num">{Math.round(settings.musicVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.musicVolume}
                onChange={(e) => onUpdateSettings({ musicVolume: Number(e.target.value) })}
                className="w-full accent-blue-500"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex justify-between text-slate-300">
                <span>Sound Effects</span>
                <span className="font-mono-num">{Math.round(settings.sfxVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.sfxVolume}
                onChange={(e) => onUpdateSettings({ sfxVolume: Number(e.target.value) })}
                className="w-full accent-blue-500"
              />
            </label>

            <label className="flex items-center justify-between pt-2 border-t border-slate-800 text-slate-200">
              <span>Mute All Audio</span>
              <input
                type="checkbox"
                checked={settings.muted}
                onChange={(e) => onUpdateSettings({ muted: e.target.checked })}
                className="accent-blue-500"
              />
            </label>

            <label className="flex items-center justify-between text-slate-200">
              <span>Haptic Vibration on Dice & Captures</span>
              <input
                type="checkbox"
                checked={settings.vibration}
                onChange={(e) => onUpdateSettings({ vibration: e.target.checked })}
                className="accent-blue-500"
              />
            </label>
          </div>
        </section>

        {/* Display, Theme & Language */}
        <section className="rounded-2xl bg-[#101A36] border border-slate-800 p-5 space-y-4">
          <h2 className="font-display font-bold text-lg text-white flex items-center gap-2">
            <Globe className="w-5 h-5 text-emerald-400" />
            Interface & Language
          </h2>

          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-200">Appearance Mode</span>
              <div className="flex items-center gap-1 p-1 rounded-xl bg-[#0B132B] border border-slate-800">
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ theme: 'dark' })}
                  className={`flex items-center gap-1 px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                    settings.theme === 'dark' ? 'bg-blue-600 text-white' : 'text-slate-400'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" /> Midnight
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ theme: 'light' })}
                  className={`flex items-center gap-1 px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                    settings.theme === 'light' ? 'bg-blue-600 text-white' : 'text-slate-400'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" /> Daylight
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-slate-200">Language</span>
              <select
                value={settings.language}
                onChange={(e) => onUpdateSettings({ language: e.target.value as UserSettings['language'] })}
                className="rounded-xl bg-[#0B132B] border border-slate-700 px-3 py-1.5 text-xs text-white"
              >
                <option value="en">English (Global)</option>
                <option value="es">Español</option>
                <option value="hi">हिन्दी</option>
                <option value="fr">Français</option>
              </select>
            </div>

            <label className="flex items-center justify-between pt-2 border-t border-slate-800 text-slate-200">
              <span>Auto-Move When Only 1 Legal Token</span>
              <input
                type="checkbox"
                checked={settings.autoMoveSingleOption}
                onChange={(e) => onUpdateSettings({ autoMoveSingleOption: e.target.checked })}
                className="accent-blue-500"
              />
            </label>
          </div>
        </section>

        {/* Accessibility */}
        <section className="rounded-2xl bg-[#101A36] border border-slate-800 p-5 space-y-3">
          <h2 className="font-display font-bold text-lg text-white flex items-center gap-2">
            <Accessibility className="w-5 h-5 text-amber-400" />
            Accessibility
          </h2>
          <div className="space-y-3 text-xs">
            <label className="flex items-center justify-between text-slate-200">
              <span>High-Contrast Colorblind Pawn Letters (R/G/Y/B/P/C)</span>
              <input
                type="checkbox"
                checked={settings.highContrastTokens}
                onChange={(e) => onUpdateSettings({ highContrastTokens: e.target.checked })}
                className="accent-blue-500"
              />
            </label>
            <label className="flex items-center justify-between text-slate-200">
              <span>Reduced Motion & Confetti Effects</span>
              <input
                type="checkbox"
                checked={settings.reducedMotion}
                onChange={(e) => onUpdateSettings({ reducedMotion: e.target.checked })}
                className="accent-blue-500"
              />
            </label>
          </div>
        </section>

        {/* Privacy, Voice & Notifications */}
        <section className="rounded-2xl bg-[#101A36] border border-slate-800 p-5 space-y-3">
          <h2 className="font-display font-bold text-lg text-white flex items-center gap-2">
            <Shield className="w-5 h-5 text-violet-400" />
            Privacy & Notifications
          </h2>
          <div className="space-y-3 text-xs">
            <label className="flex items-center justify-between text-slate-200">
              <span>Allow Incoming Friend Requests</span>
              <input
                type="checkbox"
                checked={settings.allowFriendRequests}
                onChange={(e) => onUpdateSettings({ allowFriendRequests: e.target.checked })}
                className="accent-blue-500"
              />
            </label>
            <label className="flex items-center justify-between text-slate-200">
              <span>Allow Room Voice Chat Invitations</span>
              <input
                type="checkbox"
                checked={settings.allowVoiceInvites}
                onChange={(e) => onUpdateSettings({ allowVoiceInvites: e.target.checked })}
                className="accent-blue-500"
              />
            </label>
            <label className="flex items-center justify-between text-slate-200">
              <span className="flex items-center gap-1.5">
                <Bell className="w-3.5 h-3.5 text-slate-400" />
                In-App Match & Reward Notifications
              </span>
              <input
                type="checkbox"
                checked={settings.notificationsEnabled}
                onChange={(e) => onUpdateSettings({ notificationsEnabled: e.target.checked })}
                className="accent-blue-500"
              />
            </label>
          </div>
        </section>
      </div>

      {/* Live Backend & Optional Firebase Production Guide */}
      <section className="rounded-2xl bg-[#101A36] border border-slate-800 p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 className="font-display font-bold text-lg text-white flex items-center gap-2">
            <Server className="w-5 h-5 text-blue-400" />
            Multiplayer Server & Cloud Persistence Guide
          </h2>
          <span
            className={`text-xs font-semibold ${
              connectionState === 'connected' ? 'text-emerald-400' : 'text-amber-400'
            }`}
          >
            WebSocket Server: {connectionState === 'connected' ? 'Connected' : 'Reconnecting'}
          </span>
        </div>

        <p className="text-xs text-slate-300 leading-relaxed">
          Online matchmaking, private rooms, server-authoritative dice rolls (`crypto.randomInt`), legal move validation, and WebRTC voice signaling are powered live by the integrated Node.js Express + WebSocket server (`server.ts`). Because Firebase provisioning was skipped during setup, player profiles, unlocked cosmetics, and match history are persisted locally in browser storage rather than cloud Firestore.
        </p>

        <div className="rounded-xl bg-[#0B132B] border border-slate-800 p-3.5 text-xs text-slate-400 space-y-1">
          <p className="font-semibold text-slate-200 flex items-center gap-1.5">
            <HelpCircle className="w-3.5 h-3.5 text-blue-400" />
            Activating Cloud Firebase Accounts Later
          </p>
          <p>
            1. Create a Firebase project and enable Google Authentication + Cloud Firestore.
          </p>
          <p>
            2. Add your client config to `.env` (`VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_PROJECT_ID`, etc.) and deploy Firestore security rules for `/users` and `/matches`.
          </p>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="button"
            onClick={onResetLocalData}
            className="px-4 py-2 rounded-xl bg-rose-950/50 hover:bg-rose-900/60 border border-rose-500/40 text-rose-300 text-xs font-semibold cursor-pointer"
          >
            Reset Local Profile & Progress
          </button>
        </div>
      </section>
    </div>
  );
};
