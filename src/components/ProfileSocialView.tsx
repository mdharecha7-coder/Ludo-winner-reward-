import React, { useState } from 'react';
import {
  Award,
  Check,
  Edit3,
  ShieldBan,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { BOARD_THEMES, DICE_SKINS } from '../data/catalog';
import type {
  AchievementItem,
  BoardThemeId,
  DiceSkinId,
  FriendItem,
  FriendRequestItem,
  MatchHistoryItem,
  UserProfile,
} from '../types/game';
import { PlayerAvatar } from './PlayerAvatar';

interface LeaderboardEntry {
  playerId: string;
  username: string;
  country: string;
  avatarId: string;
  level: number;
  wins: number;
  points: number;
  winRate: number;
  seasonRank: string;
}

interface ProfileSocialViewProps {
  profile: UserProfile;
  achievements: AchievementItem[];
  friends: FriendItem[];
  friendRequests: FriendRequestItem[];
  matchHistory: MatchHistoryItem[];
  leaderboardEntries: LeaderboardEntry[];
  leaderboardScope: 'global' | 'regional' | 'seasonal';
  onChangeLeaderboardScope: (scope: 'global' | 'regional' | 'seasonal') => void;
  onUpdateProfile: (patch: Partial<UserProfile>) => void;
  onClaimAchievement: (id: string) => void;
  onAcceptRequest: (reqId: string) => void;
  onDeclineRequest: (reqId: string) => void;
  onToggleFollowFriend: (friendId: string) => void;
  onToggleBlockFriend: (friendId: string) => void;
  onInviteFriendToRoom: (friendName: string) => void;
  onEquipDice: (skinId: DiceSkinId) => void;
  onEquipBoard: (boardId: BoardThemeId) => void;
}

export const ProfileSocialView: React.FC<ProfileSocialViewProps> = ({
  profile,
  achievements,
  friends,
  friendRequests,
  matchHistory,
  leaderboardEntries,
  leaderboardScope,
  onChangeLeaderboardScope,
  onUpdateProfile,
  onClaimAchievement,
  onAcceptRequest,
  onDeclineRequest,
  onToggleFollowFriend,
  onToggleBlockFriend,
  onInviteFriendToRoom,
  onEquipDice,
  onEquipBoard,
}) => {
  const [subTab, setSubTab] = useState<'overview' | 'leaderboard' | 'friends' | 'history'>('overview');
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState(profile.username);
  const [draftStatus, setDraftStatus] = useState(profile.customStatus);
  const [draftCountry, setDraftCountry] = useState(profile.country);

  const winRate =
    profile.totalMatches > 0 ? Math.round((profile.wins / profile.totalMatches) * 100) : 0;

  const saveProfileEdits = () => {
    soundEngine.play('click');
    onUpdateProfile({
      username: draftName.trim().slice(0, 20) || profile.username,
      customStatus: draftStatus.trim().slice(0, 48) || 'Ready to play',
      country: draftCountry.trim().slice(0, 24) || 'Global',
    });
    setEditing(false);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Hero Profile Header Card */}
      <section className="rounded-3xl bg-[#101A36] border border-slate-800/90 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <PlayerAvatar
            avatarId={profile.equippedAvatar}
            frameId={profile.equippedFrame}
            name={profile.username}
            size="xl"
          />

          <div className="space-y-1.5">
            {editing ? (
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  maxLength={20}
                  className="rounded-lg bg-[#0B132B] border border-slate-700 px-3 py-1.5 text-sm text-white"
                  placeholder="Username"
                />
                <input
                  type="text"
                  value={draftStatus}
                  onChange={(e) => setDraftStatus(e.target.value)}
                  maxLength={48}
                  className="rounded-lg bg-[#0B132B] border border-slate-700 px-3 py-1.5 text-sm text-white"
                  placeholder="Custom status"
                />
                <input
                  type="text"
                  value={draftCountry}
                  onChange={(e) => setDraftCountry(e.target.value)}
                  maxLength={24}
                  className="rounded-lg bg-[#0B132B] border border-slate-700 px-3 py-1.5 text-sm text-white w-28"
                  placeholder="Country"
                />
                <button
                  type="button"
                  onClick={saveProfileEdits}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
                >
                  Save
                </button>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-2.5">
                  <h1 className="font-display font-extrabold text-2xl text-white">
                    {profile.username}
                  </h1>
                  <span className="text-xs font-mono-num text-slate-400">{profile.tag}</span>
                  <button
                    type="button"
                    onClick={() => setEditing(true)}
                    aria-label="Edit profile"
                    className="p-1 text-slate-400 hover:text-white cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-xs text-slate-300">
                  {profile.customStatus} · {profile.country} · ID {profile.id}
                </p>
                <p className="text-xs text-blue-400">
                  Badges: {profile.unlockedBadges.join(' · ')}
                </p>
              </>
            )}
          </div>
        </div>

        {/* Key Career Stats */}
        <div className="grid grid-cols-4 gap-4 sm:gap-6 border-t lg:border-t-0 lg:border-l border-slate-800 pt-4 lg:pt-0 lg:pl-6 text-center">
          <div>
            <p className="font-mono-num font-bold text-xl text-white">{profile.wins}</p>
            <p className="text-[11px] text-slate-400">Wins</p>
          </div>
          <div>
            <p className="font-mono-num font-bold text-xl text-white">{profile.totalMatches}</p>
            <p className="text-[11px] text-slate-400">Matches</p>
          </div>
          <div>
            <p className="font-mono-num font-bold text-xl text-emerald-400">{winRate}%</p>
            <p className="text-[11px] text-slate-400">Win Rate</p>
          </div>
          <div>
            <p className="font-mono-num font-bold text-xl text-amber-400">{profile.bestStreak}</p>
            <p className="text-[11px] text-slate-400">Best Streak</p>
          </div>
        </div>
      </section>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {[
          { id: 'overview' as const, label: 'Inventory & Achievements' },
          { id: 'leaderboard' as const, label: 'Leaderboards' },
          { id: 'friends' as const, label: `Friends (${friends.filter((f) => !f.blocked).length})` },
          { id: 'history' as const, label: 'Match History' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              soundEngine.play('click');
              setSubTab(t.id);
            }}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              subTab === t.id
                ? 'bg-blue-600 text-white'
                : 'bg-[#101A36] border border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Overview: Quick Inventory & Achievements */}
      {subTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 rounded-2xl bg-[#101A36] border border-slate-800 p-5 space-y-4">
            <h2 className="font-display font-bold text-lg text-white">Equipped Loadout</h2>

            <div className="space-y-3">
              <div>
                <p className="text-xs text-slate-400 mb-2">Unlocked Dice Skins</p>
                <div className="flex flex-wrap gap-2">
                  {profile.unlockedDice.map((id) => {
                    const skin = DICE_SKINS.find((d) => d.id === id);
                    if (!skin) return null;
                    const active = profile.equippedDice === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onEquipDice(id)}
                        className={`px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                          active
                            ? 'bg-blue-600/20 border-blue-400 text-white'
                            : 'bg-[#0B132B] border-slate-800 text-slate-300 hover:text-white'
                        }`}
                      >
                        {skin.name} {active ? '(Active)' : ''}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="text-xs text-slate-400 mb-2">Unlocked Board Themes</p>
                <div className="flex flex-wrap gap-2">
                  {profile.unlockedBoards.map((id) => {
                    const bt = BOARD_THEMES.find((b) => b.id === id);
                    if (!bt) return null;
                    const active = profile.equippedBoard === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onEquipBoard(id)}
                        className={`px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                          active
                            ? 'bg-blue-600/20 border-blue-400 text-white'
                            : 'bg-[#0B132B] border-slate-800 text-slate-300 hover:text-white'
                        }`}
                      >
                        {bt.name} {active ? '(Active)' : ''}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 rounded-2xl bg-[#101A36] border border-slate-800 p-5 space-y-3">
            <h2 className="font-display font-bold text-lg text-white flex items-center gap-2">
              <Award className="w-5 h-5 text-amber-400" />
              Achievements
            </h2>
            <div className="space-y-2.5">
              {achievements.map((ach) => (
                <div
                  key={ach.id}
                  className="rounded-xl bg-[#0B132B] border border-slate-800 p-3.5 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-bold text-white">{ach.title}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{ach.description}</p>
                    <p className="text-[11px] text-cyan-400 mt-1 font-mono-num">
                      Progress: {Math.min(ach.progress, ach.target)}/{ach.target} · +{ach.rewardGems} Gems
                    </p>
                  </div>
                  {ach.unlocked && !ach.claimed ? (
                    <button
                      type="button"
                      onClick={() => onClaimAchievement(ach.id)}
                      className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer whitespace-nowrap"
                    >
                      Claim
                    </button>
                  ) : ach.claimed ? (
                    <span className="text-xs text-emerald-400 font-semibold flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" /> Unlocked
                    </span>
                  ) : (
                    <span className="text-xs text-slate-500">Locked</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Leaderboards Tab */}
      {subTab === 'leaderboard' && (
        <div className="rounded-2xl bg-[#101A36] border border-slate-800 p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="font-display font-bold text-lg text-white flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-400" />
              Rankings
            </h2>
            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#0B132B] border border-slate-800">
              {(['global', 'regional', 'seasonal'] as const).map((sc) => (
                <button
                  key={sc}
                  type="button"
                  onClick={() => onChangeLeaderboardScope(sc)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                    leaderboardScope === sc
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {sc}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-xs text-slate-400">
                  <th className="py-2.5 pr-4">Rank</th>
                  <th className="py-2.5 pr-4">Player</th>
                  <th className="py-2.5 pr-4">Region</th>
                  <th className="py-2.5 pr-4">Tier</th>
                  <th className="py-2.5 pr-4 text-right">Wins</th>
                  <th className="py-2.5 text-right">Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {leaderboardEntries.map((row, idx) => (
                  <tr
                    key={row.playerId}
                    className={row.playerId === profile.id ? 'bg-blue-950/35' : ''}
                  >
                    <td className="py-3 pr-4 font-mono-num font-bold text-amber-400">
                      #{idx + 1}
                    </td>
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-2.5">
                        <PlayerAvatar avatarId={row.avatarId} name={row.username} size="xs" />
                        <span className="font-semibold text-white">
                          {row.username} {row.playerId === profile.id ? '(You)' : ''}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-slate-400 text-xs">{row.country}</td>
                    <td className="py-3 pr-4 text-blue-300 text-xs font-medium">{row.seasonRank}</td>
                    <td className="py-3 pr-4 text-right font-mono-num text-slate-200">{row.wins}</td>
                    <td className="py-3 text-right font-mono-num font-bold text-white">
                      {row.points.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Friends & Requests Tab */}
      {subTab === 'friends' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 rounded-2xl bg-[#101A36] border border-slate-800 p-5 space-y-3">
            <h2 className="font-display font-bold text-lg text-white flex items-center gap-2">
              <Users className="w-5 h-5 text-blue-400" />
              Friends List
            </h2>
            <div className="space-y-2.5">
              {friends.map((f) => (
                <div
                  key={f.id}
                  className="rounded-xl bg-[#0B132B] border border-slate-800 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <PlayerAvatar avatarId={f.avatarId} frameId={f.frameId} name={f.name} size="sm" />
                    <div>
                      <p className="text-sm font-bold text-white">
                        {f.name} <span className="text-xs font-mono-num text-slate-400">{f.tag}</span>
                      </p>
                      <p className="text-xs text-slate-400">
                        Lvl {f.level} · {f.blocked ? 'Blocked' : f.customStatus}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {!f.blocked && (
                      <>
                        <button
                          type="button"
                          onClick={() => onInviteFriendToRoom(f.name)}
                          className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                        >
                          Invite
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleFollowFriend(f.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium cursor-pointer whitespace-nowrap"
                        >
                          {f.following ? 'Following' : 'Follow'}
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => onToggleBlockFriend(f.id)}
                      title={f.blocked ? 'Unblock player' : 'Block player'}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-950 text-slate-400 hover:text-rose-400 cursor-pointer"
                    >
                      <ShieldBan className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl bg-[#101A36] border border-slate-800 p-5 space-y-3">
            <h2 className="font-display font-bold text-lg text-white flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-emerald-400" />
              Friend Requests ({friendRequests.length})
            </h2>
            {friendRequests.length === 0 ? (
              <p className="text-xs text-slate-400">No pending friend requests right now.</p>
            ) : (
              <div className="space-y-2.5">
                {friendRequests.map((req) => (
                  <div
                    key={req.id}
                    className="rounded-xl bg-[#0B132B] border border-slate-800 p-3 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2.5">
                      <PlayerAvatar avatarId={req.avatarId} name={req.fromName} size="sm" />
                      <div>
                        <p className="text-xs font-bold text-white">
                          {req.fromName} <span className="text-slate-400 font-mono-num">{req.fromTag}</span>
                        </p>
                        <p className="text-[11px] text-slate-400">Lvl {req.level}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onAcceptRequest(req.id)}
                        className="p-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
                        title="Accept"
                      >
                        <UserCheck className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeclineRequest(req.id)}
                        className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 cursor-pointer"
                      >
                        Ignore
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Match History Tab */}
      {subTab === 'history' && (
        <div className="rounded-2xl bg-[#101A36] border border-slate-800 p-5 space-y-3">
          <h2 className="font-display font-bold text-lg text-white">Recent Match History</h2>
          {matchHistory.length === 0 ? (
            <p className="text-sm text-slate-400">
              Complete your first match in any mode to record full statistics here.
            </p>
          ) : (
            <div className="space-y-2.5">
              {matchHistory.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl bg-[#0B132B] border border-slate-800 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <p className="text-sm font-bold text-white">
                      {item.modeTitle}{' '}
                      <span
                        className={`ml-2 text-xs font-mono-num ${
                          item.result === 'WIN' ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {item.result} · #{item.placement}/{item.playerCount}
                      </span>
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {item.date} · vs {item.opponents.join(', ')}
                    </p>
                  </div>
                  <div className="text-xs font-mono-num text-slate-300">
                    {item.captures} captures · +{item.coinsEarned} Coins · +{item.xpEarned} XP
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
