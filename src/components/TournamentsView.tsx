import React, { useState } from 'react';
import { Award, CheckCircle2, Play, Plus, Trophy, Users } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import type { TournamentItem, UserProfile } from '../types/game';

interface TournamentsViewProps {
  tournaments: TournamentItem[];
  profile: UserProfile;
  onRegisterTournament: (tournamentId: string) => void;
  onPlayBracketMatch: (tournament: TournamentItem, opponentName: string, roundIndex: number) => void;
  onCreatePrivateTournament: (title: string, mode: TournamentItem['mode'], entryCoins: number) => void;
}

export const TournamentsView: React.FC<TournamentsViewProps> = ({
  tournaments,
  profile,
  onRegisterTournament,
  onPlayBracketMatch,
  onCreatePrivateTournament,
}) => {
  const [filter, setFilter] = useState<'all' | TournamentItem['category']>('all');
  const [selectedId, setSelectedId] = useState<string>(tournaments[0]?.id ?? '');
  const [showCreate, setShowCreate] = useState(false);
  const [newTitle, setNewTitle] = useState('Weekend Friends Cup');
  const [newMode, setNewMode] = useState<TournamentItem['mode']>('blitz');
  const [newEntry, setNewEntry] = useState(100);

  const visible = filter === 'all' ? tournaments : tournaments.filter((t) => t.category === filter);
  const activeTournament = tournaments.find((t) => t.id === selectedId) ?? visible[0] ?? tournaments[0];

  const getNextUserMatch = (t: TournamentItem) => {
    for (const m of t.bracket) {
      if ((m.slotA === 'You' || m.slotB === 'You') && !m.winner) {
        const opponent = m.slotA === 'You' ? m.slotB : m.slotA;
        if (opponent !== 'TBD') return { match: m, opponent };
      }
    }
    return null;
  };

  const nextMatch = activeTournament ? getNextUserMatch(activeTournament) : null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display font-extrabold text-3xl text-white">Arena Tournaments</h1>
          <p className="text-sm text-slate-400 mt-1">
            Compete in Daily, Weekly, and Knockout brackets using virtual coins for badges, trophies, and seasonal rank points. No real-money wagering.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            soundEngine.play('click');
            setShowCreate((v) => !v);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Host Private Tournament
        </button>
      </div>

      {/* Create Private Tournament Form */}
      {showCreate && (
        <div className="rounded-2xl bg-[#101A36] border border-blue-500/40 p-5 grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
          <div>
            <label className="text-xs text-slate-400 block mb-1">Tournament Name</label>
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              maxLength={32}
              className="w-full rounded-xl bg-[#0B132B] border border-slate-700 px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="text-xs text-slate-400 block mb-1">Format</label>
            <select
              value={newMode}
              onChange={(e) => setNewMode(e.target.value as TournamentItem['mode'])}
              className="w-full rounded-xl bg-[#0B132B] border border-slate-700 px-3 py-2 text-sm text-white"
            >
              <option value="classic">Classic Ludo</option>
              <option value="blitz">Blitz Ludo</option>
              <option value="chaos">Chaos Ludo</option>
              <option value="snakes_ladders">Snakes & Ladders</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-slate-400 block mb-1">Virtual Coin Entry</label>
            <input
              type="number"
              min={0}
              max={2000}
              step={50}
              value={newEntry}
              onChange={(e) => setNewEntry(Math.max(0, Number(e.target.value)))}
              className="w-full rounded-xl bg-[#0B132B] border border-slate-700 px-3 py-2 text-sm font-mono-num text-white"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              if (!newTitle.trim()) return;
              onCreatePrivateTournament(newTitle.trim(), newMode, newEntry);
              setShowCreate(false);
            }}
            className="py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            Create Bracket
          </button>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {(['all', 'daily', 'weekly', 'knockout', 'leaderboard', 'private'] as const).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => {
              soundEngine.play('click');
              setFilter(cat);
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold capitalize transition-colors cursor-pointer whitespace-nowrap ${
              filter === cat
                ? 'bg-blue-600 text-white'
                : 'bg-[#101A36] border border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Tournament Grid + Active Bracket Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left List */}
        <div className="lg:col-span-5 space-y-3">
          {visible.map((t) => {
            const isSelected = activeTournament?.id === t.id;
            return (
              <div
                key={t.id}
                onClick={() => setSelectedId(t.id)}
                className={`rounded-2xl p-4 border transition-colors cursor-pointer space-y-3 ${
                  isSelected
                    ? 'bg-[#152247] border-blue-400/70'
                    : 'bg-[#101A36] border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] text-blue-400 font-semibold capitalize">
                      {t.category} · {t.startsInLabel}
                    </p>
                    <h2 className="font-display font-bold text-lg text-white mt-0.5">{t.title}</h2>
                  </div>
                  <Trophy className={`w-5 h-5 shrink-0 ${t.userWon ? 'text-amber-400' : 'text-slate-500'}`} />
                </div>

                <div className="flex items-center justify-between text-xs text-slate-300 font-mono-num">
                  <span>Entry: {t.entryCoins} Coins</span>
                  <span className="text-amber-400">
                    Prize: {t.prizeCoins.toLocaleString()} Coins + {t.prizeGems} Gems
                  </span>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-800/80">
                  <span className="text-xs text-slate-400 flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" />
                    {t.playersJoined}/{t.maxPlayers} Competitors
                  </span>
                  {t.userWon ? (
                    <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Champion
                    </span>
                  ) : t.registered ? (
                    <span className="text-xs font-semibold text-blue-300">Registered</span>
                  ) : (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRegisterTournament(t.id);
                      }}
                      disabled={profile.coins < t.entryCoins}
                      className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-semibold cursor-pointer"
                    >
                      Register
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Right Interactive Bracket */}
        {activeTournament && (
          <div className="lg:col-span-7 rounded-2xl bg-[#101A36] border border-slate-800/90 p-5 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
              <div>
                <h2 className="font-display font-bold text-xl text-white">
                  {activeTournament.title} Bracket
                </h2>
                <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1.5">
                  <Award className="w-3.5 h-3.5 text-amber-400" />
                  Champion Badge: {activeTournament.prizeBadge}
                </p>
              </div>

              {!activeTournament.registered ? (
                <button
                  type="button"
                  onClick={() => onRegisterTournament(activeTournament.id)}
                  disabled={profile.coins < activeTournament.entryCoins}
                  className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  Enter ({activeTournament.entryCoins} Coins)
                </button>
              ) : activeTournament.userWon ? (
                <span className="text-sm font-bold text-amber-400">Tournament Won!</span>
              ) : nextMatch ? (
                <button
                  type="button"
                  onClick={() =>
                    onPlayBracketMatch(
                      activeTournament,
                      nextMatch.opponent,
                      nextMatch.match.round
                    )
                  }
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Play {nextMatch.match.round === 0 ? 'Quarterfinal' : nextMatch.match.round === 1 ? 'Semifinal' : 'Grand Final'} vs {nextMatch.opponent}
                </button>
              ) : null}
            </div>

            {/* 3-Round Visual Bracket */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[0, 1, 2].map((roundIdx) => {
                const roundMatches = activeTournament.bracket.filter((m) => m.round === roundIdx);
                const roundTitle =
                  roundIdx === 0 ? 'Quarterfinals' : roundIdx === 1 ? 'Semifinals' : 'Grand Final';

                return (
                  <div key={roundIdx} className="space-y-3">
                    <h3 className="text-xs font-semibold text-slate-400">{roundTitle}</h3>
                    <div className="space-y-2.5">
                      {roundMatches.map((m) => (
                        <div
                          key={m.id}
                          className={`rounded-xl border p-3 space-y-1.5 text-xs ${
                            m.slotA === 'You' || m.slotB === 'You'
                              ? 'bg-blue-950/40 border-blue-500/50'
                              : 'bg-[#0B132B] border-slate-800'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className={m.winner === m.slotA ? 'font-bold text-emerald-400' : 'text-slate-200'}>
                              {m.slotA}
                            </span>
                            {m.winner === m.slotA && <span className="text-[10px] text-emerald-400">WIN</span>}
                          </div>
                          <div className="h-px bg-slate-800" />
                          <div className="flex items-center justify-between">
                            <span className={m.winner === m.slotB ? 'font-bold text-emerald-400' : 'text-slate-200'}>
                              {m.slotB}
                            </span>
                            {m.winner === m.slotB && <span className="text-[10px] text-emerald-400">WIN</span>}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
