import { z } from "zod";

// Game Phases
export type GamePhase = 'lobby' | 'truth-telling' | 'voting' | 'results';

// Player Schema
export const playerSchema = z.object({
  id: z.string(),
  name: z.string().min(1).max(20),
  socketId: z.string().optional(),
  score: z.number().default(0),
  isHost: z.boolean().default(false),
  isTruthTeller: z.boolean().default(false),
  isReady: z.boolean().default(false),
  hasVoted: z.boolean().default(false),
  votedFor: z.string().optional(),
  isConnected: z.boolean().default(true),
  lastSeen: z.date().default(() => new Date()),
});

export type Player = z.infer<typeof playerSchema>;
export type InsertPlayer = z.infer<typeof playerSchema>;

// Host Settings Schema
export const hostSettingsSchema = z.object({
  maxPlayers: z.number().min(3).max(16).default(8),
  roundCount: z.number().min(1).max(20).default(5),
  votingTimeLimit: z.number().min(30).max(300).default(60), // seconds
  truthTellingTimeLimit: z.number().min(60).max(600).default(120), // seconds
  allowMidRoundJoins: z.boolean().default(false),
  allowTruthTellerRepeat: z.boolean().default(false),
  aiDifficulty: z.enum(['easy', 'medium', 'hard']).default('medium'),
});

export type HostSettings = z.infer<typeof hostSettingsSchema>;

// Statement Schema
export const statementSchema = z.object({
  id: z.string(),
  text: z.string().min(10).max(500),
  type: z.enum(['truth', 'ai']),
  authorId: z.string().optional(),
  believabilityScore: z.number().min(0).max(1).optional(),
  aiPromptUsed: z.string().optional(),
});

export type Statement = z.infer<typeof statementSchema>;

// Vote Result Schema
export const voteResultSchema = z.object({
  playerId: z.string(),
  playerName: z.string(),
  votedFor: z.string(),
  wasCorrect: z.boolean(),
  pointsEarned: z.number(),
});

export type VoteResult = z.infer<typeof voteResultSchema>;

// Round Schema
export const roundSchema = z.object({
  number: z.number(),
  truthTellerId: z.string(),
  truthStatement: statementSchema.optional(),
  aiStatement: statementSchema.optional(),
  votes: z.record(z.string(), z.string()), // playerId -> statementId
  results: z.array(voteResultSchema).default([]),
  phase: z.enum(['truth-telling', 'voting', 'results']),
  startTime: z.date(),
  endTime: z.date().optional(),
  votingDeadline: z.date().optional(),
});

export type Round = z.infer<typeof roundSchema>;

// Lobby Schema
export const lobbySchema = z.object({
  id: z.string(),
  name: z.string().optional(),
  hostId: z.string(),
  players: z.array(playerSchema).default([]),
  settings: hostSettingsSchema,
  gamePhase: z.enum(['lobby', 'active', 'finished']),
  currentRound: z.number().default(0),
  rounds: z.array(roundSchema).default([]),
  truthTellerHistory: z.array(z.string()).default([]), // Track who has been truth teller
  createdAt: z.date().default(() => new Date()),
  updatedAt: z.date().default(() => new Date()),
  isPrivate: z.boolean().default(false),
});

export type Lobby = z.infer<typeof lobbySchema>;
export type InsertLobby = Omit<z.infer<typeof lobbySchema>, 'id' | 'createdAt' | 'updatedAt'>;

// API Request/Response Schemas
export const createLobbySchema = z.object({
  playerName: z.string().min(1).max(20),
  settings: hostSettingsSchema.optional(),
  isPrivate: z.boolean().default(false),
});

export const joinLobbySchema = z.object({
  lobbyId: z.string(),
  playerName: z.string().min(1).max(20),
});

export const submitStatementSchema = z.object({
  lobbyId: z.string(),
  playerId: z.string(),
  statement: z.string().min(10).max(500),
});

export const voteSchema = z.object({
  lobbyId: z.string(),
  playerId: z.string(),
  statementId: z.string(),
});

export const updateHostSettingsSchema = z.object({
  lobbyId: z.string(),
  hostId: z.string(),
  settings: hostSettingsSchema,
});

// Socket Event Types
export interface ServerToClientEvents {
  playerJoined: (player: Player) => void;
  playerLeft: (playerId: string) => void;
  playerReady: (playerId: string, isReady: boolean) => void;
  gameStarted: (lobby: Lobby) => void;
  roundStarted: (round: Round) => void;
  statementsReady: (truthStatement: Statement, aiStatement: Statement) => void;
  playerVoted: (playerId: string) => void;
  roundResults: (results: VoteResult[], truthTeller: Player) => void;
  gameEnded: (finalScores: Player[]) => void;
  lobbyUpdated: (lobby: Lobby) => void;
  error: (message: string) => void;
  reconnected: (lobby: Lobby, player: Player) => void;
  timeUpdate: (remainingTime: number) => void;
}

export interface ClientToServerEvents {
  createLobby: (data: z.infer<typeof createLobbySchema>, callback: (result: { success: boolean, lobby?: Lobby, error?: string }) => void) => void;
  joinLobby: (data: z.infer<typeof joinLobbySchema>, callback: (result: { success: boolean, lobby?: Lobby, player?: Player, error?: string }) => void) => void;
  toggleReady: (lobbyId: string, playerId: string) => void;
  startGame: (lobbyId: string, hostId: string) => void;
  submitStatement: (data: z.infer<typeof submitStatementSchema>) => void;
  vote: (data: z.infer<typeof voteSchema>) => void;
  updateHostSettings: (data: z.infer<typeof updateHostSettingsSchema>) => void;
  leaveLobby: (lobbyId: string, playerId: string) => void;
  reconnect: (lobbyId: string, playerId: string) => void;
}
