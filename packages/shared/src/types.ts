// ============================================================================
// USER & AUTHENTICATION
// ============================================================================

export interface User {
  id: string;
  username: string;
  displayName: string;
  avatar?: string;
  createdAt: Date;
}

// ============================================================================
// CHARACTER
// ============================================================================

export interface CharacterStats {
  strength: number;
  dexterity: number;
  constitution: number;
  intelligence: number;
  wisdom: number;
  charisma: number;
}

export interface Character {
  id: string;
  userId: string;
  name: string;
  race: string;
  class: string;
  level: number;
  experience: number;

  stats: CharacterStats;

  currentHp: number;
  maxHp: number;

  inventory: InventoryItem[];
  abilities: string[];

  background?: string;
  personality?: string;
  goals?: string;

  createdAt: Date;
  updatedAt: Date;
}

export interface InventoryItem {
  id: string;
  name: string;
  description: string;
  quantity: number;
  type: 'weapon' | 'armor' | 'consumable' | 'quest' | 'misc';
  properties?: Record<string, any>;
}

// ============================================================================
// GAME & SESSION
// ============================================================================

export type GameStatus = 'setup' | 'active' | 'paused' | 'completed';

export interface Game {
  id: string;
  title: string;
  description: string;
  creatorId: string;
  status: GameStatus;

  players: GamePlayer[];
  npcs: NPC[];

  currentScene: string;
  gameState: GameState;

  createdAt: Date;
  updatedAt: Date;
  lastActivityAt: Date;
}

export interface GamePlayer {
  userId: string;
  characterId: string;
  joinedAt: Date;
  isActive: boolean;
}

export interface GameState {
  location: string;
  timeOfDay: string;
  weather?: string;
  activeEncounter?: Encounter;
  objectives: string[];
  flags: Record<string, any>; // Quest flags, story progression, etc.
}

// ============================================================================
// NPC & AI AGENTS
// ============================================================================

export interface NPC {
  id: string; // Player2 NPC ID
  gameId: string;
  name: string;
  shortName: string;
  description: string;
  personality: string;

  // Player2 specific
  player2Id?: string;
  systemPrompt: string;

  // Game stats (if NPC can be in combat)
  stats?: CharacterStats;
  currentHp?: number;
  maxHp?: number;

  isHostile: boolean;
  faction?: string;

  createdAt: Date;
}

export interface NPCSpawnConfig {
  name: string;
  shortName: string;
  description: string;
  personality: string;
  systemPrompt: string;
  isHostile?: boolean;
  faction?: string;
  stats?: CharacterStats;
}

// ============================================================================
// COMBAT & ENCOUNTERS
// ============================================================================

export interface Encounter {
  id: string;
  type: 'combat' | 'social' | 'exploration' | 'puzzle';

  participants: EncounterParticipant[];
  turnOrder: string[]; // participant IDs
  currentTurnIndex: number;

  round: number;
  status: 'active' | 'completed';

  startedAt: Date;
  completedAt?: Date;
}

export interface EncounterParticipant {
  id: string;
  type: 'player' | 'npc' | 'enemy';
  characterId?: string;
  npcId?: string;

  initiative: number;
  currentHp: number;
  maxHp: number;

  conditions: string[]; // stunned, poisoned, etc.
  position?: { x: number; y: number };
}

// ============================================================================
// CHAT & MESSAGES
// ============================================================================

export type MessageType =
  | 'player-action'
  | 'gm-narration'
  | 'npc-speech'
  | 'system'
  | 'dice-roll'
  | 'combat-action';

export interface ChatMessage {
  id: string;
  gameId: string;
  type: MessageType;

  senderId?: string; // userId or npcId
  senderName: string;

  content: string;

  // Metadata
  diceRoll?: DiceRoll;
  actionResult?: ActionResult;

  timestamp: Date;
}

export interface DiceRoll {
  notation: string; // e.g., "2d6+3"
  results: number[];
  total: number;
  modifier?: number;
  purpose?: string; // e.g., "Attack roll", "Perception check"
}

export interface ActionResult {
  action: string;
  success: boolean;
  description: string;
  effects?: string[];
}

// ============================================================================
// GAME ACTIONS
// ============================================================================

export interface PlayerAction {
  gameId: string;
  characterId: string;
  userId: string;

  actionType: 'chat' | 'ability' | 'attack' | 'move' | 'interact' | 'custom';
  content: string;

  target?: string; // target NPC or entity ID
  metadata?: Record<string, any>;

  timestamp: Date;
}

export interface GameUpdate {
  gameId: string;
  type: 'state-change' | 'npc-action' | 'encounter-update' | 'narrative';

  data: any;
  timestamp: Date;
}

// ============================================================================
// AI & MEMORY
// ============================================================================

export interface GameMemory {
  gameId: string;

  shortTerm: MemoryEntry[]; // Recent events (last session)
  longTerm: MemoryEntry[];  // Important story beats

  relationships: Record<string, Relationship>; // character/npc relationships
  discoveries: string[]; // Found items, locations, secrets

  updatedAt: Date;
}

export interface MemoryEntry {
  id: string;
  content: string;
  importance: number; // 1-10
  timestamp: Date;
  tags: string[];
}

export interface Relationship {
  entity1: string; // character or NPC ID
  entity2: string;
  type: 'friend' | 'enemy' | 'neutral' | 'romantic' | 'rival';
  strength: number; // -100 to 100
  notes?: string;
}

// ============================================================================
// API PROVIDER TYPES
// ============================================================================

export type AIProvider = 'claude' | 'openai' | 'player2';

export interface AIResponse {
  provider: AIProvider;
  content: string;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

export interface Player2NPCResponse {
  npcId: string;
  message: string;
  command?: {
    name: string;
    arguments: Record<string, any>;
  }[];
  error?: string;
}

// ============================================================================
// WEBSOCKET EVENTS
// ============================================================================

export interface WebSocketEvent {
  type: string;
  payload: any;
  timestamp: Date;
}

export type ClientEvent =
  | { type: 'game:join'; payload: { gameId: string; userId: string } }
  | { type: 'game:leave'; payload: { gameId: string; userId: string } }
  | { type: 'game:action'; payload: PlayerAction }
  | { type: 'chat:send'; payload: { gameId: string; content: string; userId: string } }
  | { type: 'dice:roll'; payload: { gameId: string; notation: string; purpose?: string } };

export type ServerEvent =
  | { type: 'game:update'; payload: GameUpdate }
  | { type: 'chat:message'; payload: ChatMessage }
  | { type: 'npc:spawn'; payload: NPC }
  | { type: 'npc:response'; payload: { npcId: string; message: string } }
  | { type: 'encounter:start'; payload: Encounter }
  | { type: 'encounter:update'; payload: Partial<Encounter> }
  | { type: 'error'; payload: { message: string; code?: string } };
