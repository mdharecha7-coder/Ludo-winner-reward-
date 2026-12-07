import crypto from 'crypto';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer as createViteServer } from 'vite';
import type {
  ActiveMatchState,
  BoardThemeId,
  ChatEmoteMessage,
  CustomRules,
  DiceSkinId,
  EngineType,
  GameModeId,
  PlayerColor,
  ProfileFrameId,
  PublicRoomSummary,
} from './src/types/game.ts';
import { createMatchState, getDefaultColorsForCount } from './src/game/matchFactory.ts';
import { applyLudo4DiceRoll, applyLudo4TokenMove } from './src/game/ludoEngine.ts';
import { applyLudo6DiceRoll, applyLudo6TokenMove } from './src/game/ludo6Engine.ts';
import { applySnakesDiceRoll } from './src/game/snakesEngine.ts';
import { chooseAIMove } from './src/game/aiEngine.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

interface RoomMember {
  playerId: string;
  name: string;
  avatarId: string;
  frameId: ProfileFrameId;
  diceSkin: DiceSkinId;
  ready: boolean;
  connected: boolean;
  isAI: boolean;
  color: PlayerColor;
  ws?: WebSocket;
}

interface ServerRoom {
  roomCode: string;
  hostId: string;
  modeId: GameModeId;
  modeTitle: string;
  engine: EngineType;
  maxPlayers: number;
  isPrivate: boolean;
  boardTheme: BoardThemeId;
  rules: CustomRules;
  status: 'lobby' | 'playing';
  members: RoomMember[];
  matchState: ActiveMatchState | null;
  voicePeers: Set<string>;
  createdAt: number;
  aiTimer?: ReturnType<typeof setTimeout>;
}

interface LeaderboardRow {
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

const rooms = new Map<string, ServerRoom>();
const clientToRoom = new Map<WebSocket, { roomCode: string; playerId: string }>();
const rateLimits = new Map<string, { count: number; resetAt: number }>();
const safetyReports: Array<{ id: string; reporterId: string; targetName: string; reason: string; createdAt: number }> = [];

const leaderboard: LeaderboardRow[] = [
  { playerId: 'lb_1', username: 'AaravApex', country: 'India', avatarId: 'nova_knight', level: 42, wins: 184, points: 9840, winRate: 74, seasonRank: 'Grandmaster' },
  { playerId: 'lb_2', username: 'KairoVex', country: 'USA', avatarId: 'cyber_fox', level: 38, wins: 162, points: 9120, winRate: 71, seasonRank: 'Grandmaster' },
  { playerId: 'lb_3', username: 'ZaraPulse', country: 'UK', avatarId: 'prism_cat', level: 35, wins: 149, points: 8650, winRate: 69, seasonRank: 'Diamond I' },
  { playerId: 'lb_4', username: 'RohanAce', country: 'India', avatarId: 'volt_striker', level: 31, wins: 128, points: 7990, winRate: 66, seasonRank: 'Diamond II' },
  { playerId: 'lb_5', username: 'SoraBlitz', country: 'Japan', avatarId: 'cyber_fox', level: 29, wins: 117, points: 7410, winRate: 64, seasonRank: 'Platinum I' },
  { playerId: 'lb_6', username: 'ElenaNova', country: 'Germany', avatarId: 'nova_knight', level: 27, wins: 105, points: 6880, winRate: 62, seasonRank: 'Platinum II' },
  { playerId: 'lb_7', username: 'LucasDrift', country: 'Brazil', avatarId: 'prism_cat', level: 24, wins: 92, points: 6250, winRate: 60, seasonRank: 'Gold I' },
  { playerId: 'lb_8', username: 'MinaOrbit', country: 'Canada', avatarId: 'crimson_ace', level: 21, wins: 80, points: 5710, winRate: 58, seasonRank: 'Gold II' },
];

function checkRateLimit(key: string, maxPerWindow: number, windowMs = 5000): boolean {
  const now = Date.now();
  const entry = rateLimits.get(key);
  if (!entry || now > entry.resetAt) {
    rateLimits.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxPerWindow) return false;
  entry.count += 1;
  return true;
}

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[crypto.randomInt(0, chars.length)];
  }
  return rooms.has(code) ? generateRoomCode() : code;
}

function sanitizeText(input: unknown, maxLen = 40): string {
  if (typeof input !== 'string') return '';
  return input.replace(/[<>]/g, '').trim().slice(0, maxLen);
}

function sendJson(ws: WebSocket | undefined, payload: unknown): void {
  if (!ws || ws.readyState !== WebSocket.OPEN) return;
  ws.send(JSON.stringify(payload));
}

function serializeRoom(room: ServerRoom) {
  return {
    roomCode: room.roomCode,
    hostId: room.hostId,
    modeId: room.modeId,
    modeTitle: room.modeTitle,
    engine: room.engine,
    maxPlayers: room.maxPlayers,
    isPrivate: room.isPrivate,
    boardTheme: room.boardTheme,
    rules: room.rules,
    status: room.status,
    members: room.members.map((m) => ({
      playerId: m.playerId,
      name: m.name,
      avatarId: m.avatarId,
      frameId: m.frameId,
      diceSkin: m.diceSkin,
      ready: m.ready,
      connected: m.connected,
      isAI: m.isAI,
      color: m.color,
    })),
    matchState: room.matchState,
    voicePeerIds: Array.from(room.voicePeers),
  };
}

function broadcastRoom(room: ServerRoom, extra?: Record<string, unknown>): void {
  const payload = {
    type: 'room:state',
    room: serializeRoom(room),
    ...extra,
  };
  for (const member of room.members) {
    if (member.ws) {
      sendJson(member.ws, payload);
    }
  }
}

function scheduleServerAITurn(room: ServerRoom): void {
  if (room.aiTimer) {
    clearTimeout(room.aiTimer);
    room.aiTimer = undefined;
  }
  const state = room.matchState;
  if (!state || state.turnPhase === 'FINISHED') return;
  const activePlayer = state.players[state.currentTurnIndex];
  if (!activePlayer || !activePlayer.isAI) return;

  room.aiTimer = setTimeout(() => {
    const cur = room.matchState;
    if (!cur || cur.turnPhase === 'FINISHED') return;
    const p = cur.players[cur.currentTurnIndex];
    if (!p || !p.isAI) return;

    if (cur.turnPhase === 'WAITING_ROLL') {
      const dice = crypto.randomInt(1, 7);
      if (cur.engine === 'snakes') {
        const res = applySnakesDiceRoll(cur, dice);
        room.matchState = res.nextState;
      } else if (cur.engine === 'ludo6') {
        room.matchState = applyLudo6DiceRoll(cur, dice);
      } else {
        room.matchState = applyLudo4DiceRoll(cur, dice);
      }
      broadcastRoom(room, { lastDiceRoll: { value: dice, playerId: p.id } });
      scheduleServerAITurn(room);
    } else if (cur.turnPhase === 'SELECTING_TOKEN') {
      const tokenId = chooseAIMove(cur);
      if (tokenId !== null) {
        if (cur.engine === 'ludo6') {
          room.matchState = applyLudo6TokenMove(cur, tokenId).nextState;
        } else {
          room.matchState = applyLudo4TokenMove(cur, tokenId, crypto.randomInt(0, 1000) / 1000).nextState;
        }
        broadcastRoom(room);
        scheduleServerAITurn(room);
      }
    }
  }, 850);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      activeRooms: rooms.size,
      serverTime: Date.now(),
    });
  });

  app.get('/api/rooms', (_req, res) => {
    const list: PublicRoomSummary[] = [];
    for (const room of rooms.values()) {
      if (!room.isPrivate) {
        const host = room.members.find((m) => m.playerId === room.hostId) ?? room.members[0];
        list.push({
          roomCode: room.roomCode,
          hostName: host?.name ?? 'Host',
          modeId: room.modeId,
          modeTitle: room.modeTitle,
          engine: room.engine,
          maxPlayers: room.maxPlayers,
          currentPlayers: room.members.length,
          status: room.status,
          isPrivate: room.isPrivate,
        });
      }
    }
    res.json({ rooms: list });
  });

  app.get('/api/leaderboard', (req, res) => {
    const scope = typeof req.query.scope === 'string' ? req.query.scope : 'global';
    const sorted = [...leaderboard].sort((a, b) => b.points - a.points);
    const filtered =
      scope === 'regional'
        ? sorted.filter((r) => r.country === 'India' || r.country === 'USA' || r.country === 'Global')
        : sorted;
    res.json({ scope, entries: filtered.slice(0, 25) });
  });

  app.post('/api/leaderboard/record', (req, res) => {
    const { playerId, username, country, avatarId, level, won, pointsDelta } = req.body ?? {};
    const safeId = sanitizeText(playerId, 40);
    const safeName = sanitizeText(username, 24);
    if (!safeId || !safeName) {
      res.status(400).json({ error: 'Invalid player payload' });
      return;
    }
    if (!checkRateLimit(`lb_${safeId}`, 10, 10000)) {
      res.status(429).json({ error: 'Rate limit exceeded' });
      return;
    }
    const delta = Math.max(0, Math.min(350, Number(pointsDelta) || 0));
    const existing = leaderboard.find((r) => r.playerId === safeId);
    if (existing) {
      existing.username = safeName;
      existing.level = Math.max(1, Math.min(200, Number(level) || existing.level));
      existing.wins += won ? 1 : 0;
      existing.points += delta;
    } else {
      leaderboard.push({
        playerId: safeId,
        username: safeName,
        country: sanitizeText(country, 24) || 'Global',
        avatarId: sanitizeText(avatarId, 24) || 'cyber_fox',
        level: Math.max(1, Math.min(200, Number(level) || 1)),
        wins: won ? 1 : 0,
        points: 1200 + delta,
        winRate: won ? 100 : 50,
        seasonRank: 'Silver I',
      });
    }
    res.json({ ok: true });
  });

  app.post('/api/validate-purchase', (req, res) => {
    const { playerId, itemId, costCoins, costGems, currentCoins, currentGems } = req.body ?? {};
    const safePlayer = sanitizeText(playerId, 40);
    const safeItem = sanitizeText(itemId, 40);
    if (!safePlayer || !safeItem) {
      res.status(400).json({ approved: false, error: 'Missing item or player ID' });
      return;
    }
    if (!checkRateLimit(`buy_${safePlayer}`, 15, 10000)) {
      res.status(429).json({ approved: false, error: 'Too many purchase requests' });
      return;
    }
    const cCoins = Math.max(0, Number(costCoins) || 0);
    const cGems = Math.max(0, Number(costGems) || 0);
    const curCoins = Math.max(0, Number(currentCoins) || 0);
    const curGems = Math.max(0, Number(currentGems) || 0);
    if (curCoins < cCoins || curGems < cGems) {
      res.status(400).json({ approved: false, error: 'Insufficient virtual balance' });
      return;
    }
    res.json({
      approved: true,
      receiptId: `rcpt_${crypto.randomBytes(6).toString('hex')}`,
      remainingCoins: curCoins - cCoins,
      remainingGems: curGems - cGems,
    });
  });

  app.post('/api/report', (req, res) => {
    const { reporterId, targetName, reason } = req.body ?? {};
    const safeReporter = sanitizeText(reporterId, 40);
    const safeTarget = sanitizeText(targetName, 32);
    const safeReason = sanitizeText(reason, 120);
    if (!safeReporter || !safeTarget || !safeReason) {
      res.status(400).json({ error: 'Report requires target and reason' });
      return;
    }
    if (!checkRateLimit(`rep_${safeReporter}`, 5, 60000)) {
      res.status(429).json({ error: 'Report rate limit reached' });
      return;
    }
    safetyReports.push({
      id: `rep_${Date.now()}`,
      reporterId: safeReporter,
      targetName: safeTarget,
      reason: safeReason,
      createdAt: Date.now(),
    });
    res.json({ ok: true, message: 'Report logged for fair-play review.' });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    sendJson(ws, { type: 'ws:connected', serverTime: Date.now() });

    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(raw.toString());
      } catch {
        sendJson(ws, { type: 'error', message: 'Invalid JSON payload' });
        return;
      }

      const type = String(msg.type || '');
      const senderInfo = clientToRoom.get(ws);

      if (type === 'room:create') {
        const playerId = sanitizeText(msg.playerId, 40) || `p_${crypto.randomBytes(4).toString('hex')}`;
        const name = sanitizeText(msg.name, 20) || 'Player';
        const engine = (msg.engine === 'ludo6' || msg.engine === 'snakes' ? msg.engine : 'ludo4') as EngineType;
        const maxPlayers = Math.max(2, Math.min(engine === 'ludo6' ? 6 : 4, Number(msg.maxPlayers) || 4));
        const modeId = (sanitizeText(msg.modeId, 24) || 'online') as GameModeId;
        const modeTitle = sanitizeText(msg.modeTitle, 32) || 'Online Ludo';
        const isPrivate = Boolean(msg.isPrivate);
        const boardTheme = (sanitizeText(msg.boardTheme, 24) || 'cyber_navy') as BoardThemeId;
        const rules = (msg.rules ?? {}) as CustomRules;

        const roomCode = generateRoomCode();
        const colors = getDefaultColorsForCount(engine, maxPlayers);

        const room: ServerRoom = {
          roomCode,
          hostId: playerId,
          modeId,
          modeTitle,
          engine,
          maxPlayers,
          isPrivate,
          boardTheme,
          rules,
          status: 'lobby',
          members: [
            {
              playerId,
              name,
              avatarId: sanitizeText(msg.avatarId, 24) || 'cyber_fox',
              frameId: (sanitizeText(msg.frameId, 24) || 'electric_blue') as ProfileFrameId,
              diceSkin: (sanitizeText(msg.diceSkin, 24) || 'neon') as DiceSkinId,
              ready: true,
              connected: true,
              isAI: false,
              color: colors[0],
              ws,
            },
          ],
          matchState: null,
          voicePeers: new Set(),
          createdAt: Date.now(),
        };

        rooms.set(roomCode, room);
        clientToRoom.set(ws, { roomCode, playerId });
        broadcastRoom(room);
        return;
      }

      if (type === 'room:join' || type === 'room:quick_match') {
        const playerId = sanitizeText(msg.playerId, 40) || `p_${crypto.randomBytes(4).toString('hex')}`;
        const name = sanitizeText(msg.name, 20) || 'Player';
        let targetRoom: ServerRoom | undefined;

        if (type === 'room:join') {
          const code = sanitizeText(msg.roomCode, 10).toUpperCase();
          targetRoom = rooms.get(code);
          if (!targetRoom) {
            sendJson(ws, { type: 'error', message: `Room ${code} not found. Check the code or create a new room.` });
            return;
          }
        } else {
          const desiredEngine = (msg.engine === 'ludo6' || msg.engine === 'snakes' ? msg.engine : 'ludo4') as EngineType;
          for (const candidate of rooms.values()) {
            if (
              !candidate.isPrivate &&
              candidate.status === 'lobby' &&
              candidate.engine === desiredEngine &&
              candidate.members.length < candidate.maxPlayers
            ) {
              targetRoom = candidate;
              break;
            }
          }
          if (!targetRoom) {
            const roomCode = generateRoomCode();
            const maxPlayers = desiredEngine === 'ludo6' ? 6 : Number(msg.maxPlayers) || 4;
            const colors = getDefaultColorsForCount(desiredEngine, maxPlayers);
            targetRoom = {
              roomCode,
              hostId: playerId,
              modeId: (sanitizeText(msg.modeId, 24) || 'online') as GameModeId,
              modeTitle: sanitizeText(msg.modeTitle, 32) || 'Online Match',
              engine: desiredEngine,
              maxPlayers,
              isPrivate: false,
              boardTheme: (sanitizeText(msg.boardTheme, 24) || 'cyber_navy') as BoardThemeId,
              rules: (msg.rules ?? {}) as CustomRules,
              status: 'lobby',
              members: [],
              matchState: null,
              voicePeers: new Set(),
              createdAt: Date.now(),
            };
            rooms.set(roomCode, targetRoom);
            targetRoom.members.push({
              playerId,
              name,
              avatarId: sanitizeText(msg.avatarId, 24) || 'cyber_fox',
              frameId: (sanitizeText(msg.frameId, 24) || 'electric_blue') as ProfileFrameId,
              diceSkin: (sanitizeText(msg.diceSkin, 24) || 'neon') as DiceSkinId,
              ready: true,
              connected: true,
              isAI: false,
              color: colors[0],
              ws,
            });
            clientToRoom.set(ws, { roomCode, playerId });
            broadcastRoom(targetRoom);
            return;
          }
        }

        // Reconnection support
        const existingMember = targetRoom.members.find((m) => m.playerId === playerId);
        if (existingMember) {
          existingMember.connected = true;
          existingMember.ws = ws;
          if (targetRoom.matchState) {
            targetRoom.matchState = {
              ...targetRoom.matchState,
              players: targetRoom.matchState.players.map((p) =>
                p.id === playerId ? { ...p, connected: true } : p
              ),
            };
          }
          clientToRoom.set(ws, { roomCode: targetRoom.roomCode, playerId });
          broadcastRoom(targetRoom);
          return;
        }

        if (targetRoom.status !== 'lobby' || targetRoom.members.length >= targetRoom.maxPlayers) {
          sendJson(ws, { type: 'error', message: 'Room is full or match already in progress.' });
          return;
        }

        const colors = getDefaultColorsForCount(targetRoom.engine, targetRoom.maxPlayers);
        const usedColors = new Set(targetRoom.members.map((m) => m.color));
        const nextColor = colors.find((c) => !usedColors.has(c)) ?? 'blue';

        targetRoom.members.push({
          playerId,
          name,
          avatarId: sanitizeText(msg.avatarId, 24) || 'nova_knight',
          frameId: (sanitizeText(msg.frameId, 24) || 'none') as ProfileFrameId,
          diceSkin: (sanitizeText(msg.diceSkin, 24) || 'classic') as DiceSkinId,
          ready: true,
          connected: true,
          isAI: false,
          color: nextColor,
          ws,
        });
        clientToRoom.set(ws, { roomCode: targetRoom.roomCode, playerId });
        broadcastRoom(targetRoom);
        return;
      }

      if (!senderInfo) return;
      const room = rooms.get(senderInfo.roomCode);
      if (!room) return;

      if (type === 'room:ready') {
        const m = room.members.find((x) => x.playerId === senderInfo.playerId);
        if (m) {
          m.ready = !m.ready;
          broadcastRoom(room);
        }
        return;
      }

      if (type === 'room:start') {
        if (room.hostId !== senderInfo.playerId) {
          sendJson(ws, { type: 'error', message: 'Only the room host can start the match.' });
          return;
        }
        const fillPracticeBots = Boolean(msg.fillPracticeBots);
        const colors = getDefaultColorsForCount(room.engine, room.maxPlayers);

        if (fillPracticeBots) {
          const botNames = ['Practice Bot Alpha', 'Practice Bot Nova', 'Practice Bot Pulse', 'Practice Bot Orion', 'Practice Bot Echo'];
          let botIdx = 0;
          while (room.members.length < room.maxPlayers) {
            const used = new Set(room.members.map((m) => m.color));
            const nextColor = colors.find((c) => !used.has(c)) ?? colors[room.members.length % colors.length];
            room.members.push({
              playerId: `bot_${crypto.randomBytes(3).toString('hex')}`,
              name: botNames[botIdx % botNames.length],
              avatarId: botIdx % 2 === 0 ? 'nova_knight' : 'prism_cat',
              frameId: 'none',
              diceSkin: 'classic',
              ready: true,
              connected: true,
              isAI: true,
              color: nextColor,
            });
            botIdx++;
          }
        }

        if (room.members.length < 2) {
          sendJson(ws, { type: 'error', message: 'Need at least 2 players (invite a friend with the room code or launch with Practice Bots).' });
          return;
        }

        // Re-assign clean opposite colors if 2-player ludo4
        const finalColors = getDefaultColorsForCount(room.engine, room.members.length);
        room.members.forEach((m, i) => {
          m.color = finalColors[i];
        });

        room.status = 'playing';
        room.matchState = createMatchState({
          modeId: room.modeId,
          modeTitle: room.modeTitle,
          engine: room.engine,
          rules: room.rules,
          boardTheme: room.boardTheme,
          isOnline: true,
          roomCode: room.roomCode,
          players: room.members.map((m) => ({
            id: m.playerId,
            name: m.name,
            color: m.color,
            avatarId: m.avatarId,
            frameId: m.frameId,
            diceSkin: m.diceSkin,
            isAI: m.isAI,
            aiDifficulty: m.isAI ? 'medium' : undefined,
            connected: m.connected,
            ready: true,
          })),
        });
        broadcastRoom(room);
        scheduleServerAITurn(room);
        return;
      }

      if (type === 'game:roll') {
        if (!checkRateLimit(`roll_${senderInfo.playerId}`, 6, 3000)) return;
        const state = room.matchState;
        if (!state || state.turnPhase !== 'WAITING_ROLL') return;
        const activePlayer = state.players[state.currentTurnIndex];
        if (!activePlayer || activePlayer.id !== senderInfo.playerId) {
          sendJson(ws, { type: 'error', message: 'Not your turn to roll.' });
          return;
        }
        const diceValue = crypto.randomInt(1, 7);
        if (state.engine === 'snakes') {
          room.matchState = applySnakesDiceRoll(state, diceValue).nextState;
        } else if (state.engine === 'ludo6') {
          room.matchState = applyLudo6DiceRoll(state, diceValue);
        } else {
          room.matchState = applyLudo4DiceRoll(state, diceValue);
        }
        broadcastRoom(room, { lastDiceRoll: { value: diceValue, playerId: senderInfo.playerId } });
        scheduleServerAITurn(room);
        return;
      }

      if (type === 'game:move') {
        if (!checkRateLimit(`move_${senderInfo.playerId}`, 8, 3000)) return;
        const state = room.matchState;
        if (!state || state.turnPhase !== 'SELECTING_TOKEN') return;
        const activePlayer = state.players[state.currentTurnIndex];
        if (!activePlayer || activePlayer.id !== senderInfo.playerId) {
          sendJson(ws, { type: 'error', message: 'Not your turn to move.' });
          return;
        }
        const tokenId = Number(msg.tokenId);
        if (!state.legalTokenIds.includes(tokenId)) {
          sendJson(ws, { type: 'error', message: 'Illegal token move rejected by server.' });
          return;
        }
        if (state.engine === 'ludo6') {
          room.matchState = applyLudo6TokenMove(state, tokenId).nextState;
        } else {
          room.matchState = applyLudo4TokenMove(state, tokenId, crypto.randomInt(0, 1000) / 1000).nextState;
        }
        broadcastRoom(room);
        scheduleServerAITurn(room);
        return;
      }

      if (type === 'game:rematch') {
        if (!room.matchState) return;
        room.matchState = createMatchState({
          modeId: room.modeId,
          modeTitle: room.modeTitle,
          engine: room.engine,
          rules: room.rules,
          boardTheme: room.boardTheme,
          isOnline: true,
          roomCode: room.roomCode,
          players: room.members.map((m) => ({
            id: m.playerId,
            name: m.name,
            color: m.color,
            avatarId: m.avatarId,
            frameId: m.frameId,
            diceSkin: m.diceSkin,
            isAI: m.isAI,
            aiDifficulty: m.isAI ? 'medium' : undefined,
            connected: m.connected,
            ready: true,
          })),
        });
        broadcastRoom(room);
        scheduleServerAITurn(room);
        return;
      }

      if (type === 'chat:send') {
        if (!checkRateLimit(`chat_${senderInfo.playerId}`, 8, 5000)) return;
        const sender = room.members.find((m) => m.playerId === senderInfo.playerId);
        if (!sender) return;
        const chatMsg: ChatEmoteMessage = {
          id: `msg_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
          senderId: sender.playerId,
          senderName: sender.name,
          senderColor: sender.color,
          kind: msg.kind === 'emote' || msg.kind === 'sticker' ? msg.kind : 'quick_chat',
          content: sanitizeText(msg.content, 60),
          timestamp: Date.now(),
        };
        if (!chatMsg.content) return;
        for (const m of room.members) {
          sendJson(m.ws, { type: 'chat:message', message: chatMsg });
        }
        return;
      }

      // Real WebRTC Voice Chat Signaling
      if (type === 'rtc:join') {
        room.voicePeers.add(senderInfo.playerId);
        const peers = Array.from(room.voicePeers);
        for (const m of room.members) {
          sendJson(m.ws, {
            type: 'rtc:peer-joined',
            peerId: senderInfo.playerId,
            voicePeerIds: peers,
          });
        }
        return;
      }

      if (type === 'rtc:leave') {
        room.voicePeers.delete(senderInfo.playerId);
        const peers = Array.from(room.voicePeers);
        for (const m of room.members) {
          sendJson(m.ws, {
            type: 'rtc:peer-left',
            peerId: senderInfo.playerId,
            voicePeerIds: peers,
          });
        }
        return;
      }

      if (type === 'rtc:offer' || type === 'rtc:answer' || type === 'rtc:ice-candidate') {
        const targetId = sanitizeText(msg.targetPeerId, 40);
        const targetMember = room.members.find((m) => m.playerId === targetId);
        if (targetMember?.ws) {
          sendJson(targetMember.ws, {
            type,
            fromPeerId: senderInfo.playerId,
            payload: msg.payload,
          });
        }
        return;
      }

      if (type === 'rtc:speaking') {
        for (const m of room.members) {
          if (m.playerId !== senderInfo.playerId) {
            sendJson(m.ws, {
              type: 'rtc:speaking',
              peerId: senderInfo.playerId,
              speaking: Boolean(msg.speaking),
            });
          }
        }
        return;
      }

      if (type === 'room:leave') {
        handleDisconnect(ws);
      }
    });

    ws.on('close', () => handleDisconnect(ws));
  });

  function handleDisconnect(ws: WebSocket) {
    const info = clientToRoom.get(ws);
    if (!info) return;
    clientToRoom.delete(ws);
    const room = rooms.get(info.roomCode);
    if (!room) return;

    room.voicePeers.delete(info.playerId);
    const member = room.members.find((m) => m.playerId === info.playerId);
    if (member) {
      member.connected = false;
      member.ws = undefined;
    }

    if (room.status === 'lobby') {
      room.members = room.members.filter((m) => m.playerId !== info.playerId);
      if (room.members.length === 0) {
        if (room.aiTimer) clearTimeout(room.aiTimer);
        rooms.delete(room.roomCode);
        return;
      }
      if (room.hostId === info.playerId) {
        room.hostId = room.members[0].playerId;
      }
    } else if (room.matchState) {
      room.matchState = {
        ...room.matchState,
        players: room.matchState.players.map((p) =>
          p.id === info.playerId ? { ...p, connected: false } : p
        ),
      };
      const anyHumansConnected = room.members.some((m) => !m.isAI && m.connected);
      if (!anyHumansConnected) {
        if (room.aiTimer) clearTimeout(room.aiTimer);
        rooms.delete(room.roomCode);
        return;
      }
    }

    broadcastRoom(room);
  }

  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`LUDOVERSE 2026 server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
