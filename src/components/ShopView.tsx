import React, { useState } from 'react';
import { Check, Gift, PackageOpen, Sparkles } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import {
  AVATARS,
  BOARD_THEMES,
  DAILY_REWARDS_SCHEDULE,
  DICE_SKINS,
  PROFILE_FRAMES,
} from '../data/catalog';
import type {
  BoardThemeId,
  DiceSkinId,
  MissionItem,
  ProfileFrameId,
  UserProfile,
} from '../types/game';
import { Dice3D } from './Dice3D';
import { PlayerAvatar } from './PlayerAvatar';

interface ShopViewProps {
  profile: UserProfile;
  missions: MissionItem[];
  canClaimDaily: boolean;
  onClaimDaily: () => void;
  onClaimMission: (missionId: string) => void;
  onOpenChest: (costCoins: number) => { coins: number; gems: number } | null;
  onPurchaseDice: (skinId: DiceSkinId, coins: number, gems: number) => void;
  onEquipDice: (skinId: DiceSkinId) => void;
  onPurchaseAvatar: (avatarId: string, coins: number, gems: number) => void;
  onEquipAvatar: (avatarId: string) => void;
  onPurchaseFrame: (frameId: ProfileFrameId, coins: number, gems: number) => void;
  onEquipFrame: (frameId: ProfileFrameId) => void;
  onPurchaseBoard: (boardId: BoardThemeId, coins: number, gems: number) => void;
  onEquipBoard: (boardId: BoardThemeId) => void;
}

export const ShopView: React.FC<ShopViewProps> = ({
  profile,
  missions,
  canClaimDaily,
  onClaimDaily,
  onClaimMission,
  onOpenChest,
  onPurchaseDice,
  onEquipDice,
  onPurchaseAvatar,
  onEquipAvatar,
  onPurchaseFrame,
  onEquipFrame,
  onPurchaseBoard,
  onEquipBoard,
}) => {
  const [tab, setTab] = useState<'dice' | 'avatars' | 'boards' | 'rewards'>('dice');
  const [rollingId, setRollingId] = useState<DiceSkinId | null>(null);
  const [chestResult, setChestResult] = useState<{ coins: number; gems: number } | null>(null);

  const handleOpenChest = () => {
    const res = onOpenChest(400);
    if (res) {
      soundEngine.play('reward');
      setChestResult(res);
      window.setTimeout(() => setChestResult(null), 4000);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Header & Balance */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display font-extrabold text-3xl text-white">Arena Shop & Rewards</h1>
          <p className="text-sm text-slate-400 mt-1">
            All items use free virtual Coins and Gems earned from matches, missions, and streaks. Cosmetics never affect fair dice odds.
          </p>
        </div>

        <div className="flex items-center gap-4 text-sm font-mono-num bg-[#101A36] border border-slate-800 px-4 py-2.5 rounded-2xl">
          <span>
            <span className="text-slate-400 mr-1.5">Coins</span>
            <strong className="text-amber-400">{profile.coins.toLocaleString()}</strong>
          </span>
          <span className="text-slate-700">/</span>
          <span>
            <span className="text-slate-400 mr-1.5">Gems</span>
            <strong className="text-cyan-400">{profile.gems.toLocaleString()}</strong>
          </span>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {[
          { id: 'dice' as const, label: '3D Dice Skins (10)' },
          { id: 'avatars' as const, label: 'Avatars & Frames' },
          { id: 'boards' as const, label: 'Board Themes' },
          { id: 'rewards' as const, label: 'Daily Streak, Chests & Missions' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              soundEngine.play('click');
              setTab(t.id);
            }}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              tab === t.id
                ? 'bg-blue-600 text-white'
                : 'bg-[#101A36] border border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* 3D Dice Skins Tab */}
      {tab === 'dice' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {DICE_SKINS.map((skin) => {
            const owned = profile.unlockedDice.includes(skin.id);
            const equipped = profile.equippedDice === skin.id;
            const affordable =
              profile.coins >= skin.priceCoins && profile.gems >= skin.priceGems;

            return (
              <div
                key={skin.id}
                className="rounded-2xl bg-[#101A36] border border-slate-800/90 p-4 flex flex-col justify-between items-center text-center gap-3"
              >
                <div className="w-full flex items-center justify-between text-[11px] text-slate-400">
                  <span>{skin.rarity}</span>
                  <span>{skin.tier}</span>
                </div>

                <Dice3D
                  value={6}
                  rolling={rollingId === skin.id}
                  skinId={skin.id}
                  size={56}
                  onRoll={() => {
                    soundEngine.play('dice_roll');
                    setRollingId(skin.id);
                    window.setTimeout(() => setRollingId(null), 650);
                  }}
                />

                <div>
                  <h3 className="font-display font-bold text-base text-white">{skin.name}</h3>
                  <p className="text-xs text-slate-400 mt-1 leading-snug">{skin.description}</p>
                </div>

                {owned ? (
                  <button
                    type="button"
                    onClick={() => onEquipDice(skin.id)}
                    disabled={equipped}
                    className={`w-full py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                      equipped
                        ? 'bg-emerald-500/20 text-emerald-300 cursor-default'
                        : 'bg-slate-800 hover:bg-blue-600 text-white'
                    }`}
                  >
                    {equipped ? 'Equipped' : 'Equip Skin'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onPurchaseDice(skin.id, skin.priceCoins, skin.priceGems)}
                    disabled={!affordable}
                    className="w-full py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-semibold cursor-pointer"
                  >
                    {skin.priceCoins > 0
                      ? `Unlock · ${skin.priceCoins} Coins`
                      : `Unlock · ${skin.priceGems} Gems`}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Avatars & Frames Tab */}
      {tab === 'avatars' && (
        <div className="space-y-6">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-lg text-white">Gaming Avatars</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              {AVATARS.map((av) => {
                const owned = profile.unlockedAvatars.includes(av.id);
                const equipped = profile.equippedAvatar === av.id;
                const affordable = profile.coins >= av.priceCoins && profile.gems >= av.priceGems;

                return (
                  <div
                    key={av.id}
                    className="rounded-2xl bg-[#101A36] border border-slate-800 p-4 flex flex-col items-center text-center gap-3"
                  >
                    <PlayerAvatar avatarId={av.id} frameId={profile.equippedFrame} size="lg" />
                    <div>
                      <p className="font-display font-bold text-sm text-white">{av.name}</p>
                      <p className="text-[11px] text-slate-400">{av.tier}</p>
                    </div>
                    {owned ? (
                      <button
                        type="button"
                        onClick={() => onEquipAvatar(av.id)}
                        disabled={equipped}
                        className={`w-full py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                          equipped
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-slate-800 hover:bg-blue-600 text-white'
                        }`}
                      >
                        {equipped ? 'Equipped' : 'Equip'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onPurchaseAvatar(av.id, av.priceCoins, av.priceGems)}
                        disabled={!affordable}
                        className="w-full py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-semibold cursor-pointer"
                      >
                        {av.priceCoins > 0 ? `${av.priceCoins} Coins` : `${av.priceGems} Gems`}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="font-display font-bold text-lg text-white">Profile Frames</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              {PROFILE_FRAMES.map((fr) => {
                const owned = profile.unlockedFrames.includes(fr.id);
                const equipped = profile.equippedFrame === fr.id;
                const affordable = profile.coins >= fr.priceCoins && profile.gems >= fr.priceGems;

                return (
                  <div
                    key={fr.id}
                    className="rounded-2xl bg-[#101A36] border border-slate-800 p-4 flex flex-col items-center text-center gap-3"
                  >
                    <PlayerAvatar avatarId={profile.equippedAvatar} frameId={fr.id} size="lg" />
                    <div>
                      <p className="font-display font-bold text-sm text-white">{fr.name}</p>
                      <p className="text-[11px] text-slate-400">{fr.tier}</p>
                    </div>
                    {owned ? (
                      <button
                        type="button"
                        onClick={() => onEquipFrame(fr.id)}
                        disabled={equipped}
                        className={`w-full py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                          equipped
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-slate-800 hover:bg-blue-600 text-white'
                        }`}
                      >
                        {equipped ? 'Equipped' : 'Equip'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onPurchaseFrame(fr.id, fr.priceCoins, fr.priceGems)}
                        disabled={!affordable}
                        className="w-full py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-semibold cursor-pointer"
                      >
                        {fr.priceCoins > 0 ? `${fr.priceCoins} Coins` : `${fr.priceGems} Gems`}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Board Themes Tab */}
      {tab === 'boards' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {BOARD_THEMES.map((bt) => {
            const owned = profile.unlockedBoards.includes(bt.id);
            const equipped = profile.equippedBoard === bt.id;
            const affordable = profile.coins >= bt.priceCoins && profile.gems >= bt.priceGems;

            return (
              <div
                key={bt.id}
                className="rounded-2xl bg-[#101A36] border border-slate-800 p-4 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  {/* Live Palette Preview Swatch */}
                  <div
                    className="h-28 rounded-xl border border-slate-700/70 p-3 grid grid-cols-2 gap-2"
                    style={{ background: bt.boardBg }}
                  >
                    <div className="rounded-lg bg-red-500/85" />
                    <div className="rounded-lg bg-emerald-500/85" />
                    <div className="rounded-lg bg-blue-500/85" />
                    <div className="rounded-lg bg-amber-500/85" />
                  </div>
                  <div>
                    <div className="flex items-center justify-between">
                      <h3 className="font-display font-bold text-base text-white">{bt.name}</h3>
                      <span className="text-[11px] text-slate-400">{bt.tier}</span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">{bt.description}</p>
                  </div>
                </div>

                {owned ? (
                  <button
                    type="button"
                    onClick={() => onEquipBoard(bt.id)}
                    disabled={equipped}
                    className={`w-full py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                      equipped
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-slate-800 hover:bg-blue-600 text-white'
                    }`}
                  >
                    {equipped ? 'Equipped Theme' : 'Apply Board Theme'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onPurchaseBoard(bt.id, bt.priceCoins, bt.priceGems)}
                    disabled={!affordable}
                    className="w-full py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-semibold cursor-pointer"
                  >
                    {bt.priceCoins > 0 ? `${bt.priceCoins} Coins` : `${bt.priceGems} Gems`}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Daily Streak, Chests & Missions Tab */}
      {tab === 'rewards' && (
        <div className="space-y-6">
          {/* 7-Day Daily Streak */}
          <div className="rounded-2xl bg-[#101A36] border border-slate-800 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display font-bold text-lg text-white flex items-center gap-2">
                  <Gift className="w-5 h-5 text-amber-400" />
                  7-Day Daily Login Streak
                </h2>
                <p className="text-xs text-slate-400">
                  Current Streak: Day {profile.dailyStreakDay} of 7
                </p>
              </div>
              <button
                type="button"
                onClick={onClaimDaily}
                disabled={!canClaimDaily}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                {canClaimDaily ? 'Claim Today’s Reward' : 'Claimed Today'}
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
              {DAILY_REWARDS_SCHEDULE.map((day) => {
                const completed = day.day < profile.dailyStreakDay || (day.day === profile.dailyStreakDay && !canClaimDaily);
                const current = day.day === profile.dailyStreakDay && canClaimDaily;
                return (
                  <div
                    key={day.day}
                    className={`rounded-xl p-3 border text-center space-y-1 ${
                      current
                        ? 'bg-amber-500/15 border-amber-400'
                        : completed
                          ? 'bg-emerald-950/30 border-emerald-500/40'
                          : 'bg-[#0B132B] border-slate-800'
                    }`}
                  >
                    <p className="text-[11px] font-semibold text-slate-300">{day.label}</p>
                    <p className="font-mono-num text-xs font-bold text-amber-400">+{day.coins} C</p>
                    {day.gems > 0 && (
                      <p className="font-mono-num text-[11px] text-cyan-400">+{day.gems} Gems</p>
                    )}
                    {completed && <Check className="w-3.5 h-3.5 text-emerald-400 mx-auto" />}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Mystery Reward Chest */}
          <div className="rounded-2xl bg-[#101A36] border border-slate-800 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-violet-500/20 border border-violet-400/40 flex items-center justify-center shrink-0">
                <PackageOpen className="w-6 h-6 text-violet-300" />
              </div>
              <div>
                <h2 className="font-display font-bold text-lg text-white">Cosmic Reward Chest</h2>
                <p className="text-xs text-slate-400">
                  Open with 400 virtual Coins for a guaranteed bundle of bonus Coins and Gems.
                </p>
                {chestResult && (
                  <p className="text-xs font-bold text-emerald-400 mt-1 flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" />
                    Opened: +{chestResult.coins} Coins & +{chestResult.gems} Gems!
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={handleOpenChest}
              disabled={profile.coins < 400}
              className="px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              Open Chest (400 Coins)
            </button>
          </div>

          {/* Missions List */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {missions.map((m) => {
              const pct = Math.min(100, Math.round((m.progress / m.target) * 100));
              const canClaim = m.progress >= m.target && !m.claimed;
              return (
                <div
                  key={m.id}
                  className="rounded-2xl bg-[#101A36] border border-slate-800 p-4 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] uppercase tracking-wide text-blue-400 font-semibold">
                        {m.period} Mission
                      </p>
                      <h3 className="font-display font-bold text-base text-white">{m.title}</h3>
                      <p className="text-xs text-slate-400 mt-0.5">{m.description}</p>
                    </div>
                    {canClaim ? (
                      <button
                        type="button"
                        onClick={() => onClaimMission(m.id)}
                        className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
                      >
                        Claim
                      </button>
                    ) : (
                      <span className="text-xs font-mono-num text-slate-400">
                        {m.claimed ? 'Completed' : `${m.progress}/${m.target}`}
                      </span>
                    )}
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full ${m.claimed ? 'bg-emerald-500' : 'bg-blue-500'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="text-xs text-amber-400 font-mono-num">
                    Reward: +{m.rewardCoins} Coins · +{m.rewardGems} Gems · +{m.rewardXp} XP
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
