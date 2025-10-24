import { v4 as uuidv4 } from 'uuid';
import { getDatabase } from '../db';
import type {
  Game,
  Character,
  ChatMessage,
  NPC,
  GameMemory,
  PlayerAction,
  DiceRoll,
} from '@p2gm/shared';
import { getClaudeService } from './claude.service';
import { getOpenAIService } from './openai.service';
import { getPlayer2Service } from './player2.service';

export class GameService {
  private db = getDatabase();
  private claudeService = getClaudeService();
  private openaiService = getOpenAIService();
  private player2Service = getPlayer2Service();

  // ============================================================================
  // GAME MANAGEMENT
  // ============================================================================

  /**
   * Create a new game
   */
  async createGame(
    title: string,
    description: string,
    creatorId: string
  ): Promise<Game> {
    const gameId = uuidv4();
    const now = Math.floor(Date.now() / 1000);

    const initialState = {
      location: 'Unknown',
      timeOfDay: 'Midday',
      objectives: [],
      flags: {},
    };

    this.db
      .prepare(
        `INSERT INTO games (id, title, description, creator_id, status, game_state, created_at, updated_at, last_activity_at)
         VALUES (?, ?, ?, ?, 'setup', ?, ?, ?, ?)`
      )
      .run(gameId, title, description, creatorId, JSON.stringify(initialState), now, now, now);

    // Initialize memory
    this.db
      .prepare(
        `INSERT INTO game_memory (game_id, short_term, long_term, relationships, discoveries)
         VALUES (?, '[]', '[]', '{}', '[]')`
      )
      .run(gameId);

    console.log(`✓ Created game: ${title} (${gameId})`);

    // Generate opening scene using AI
    await this.generateOpeningScene(gameId);

    return this.getGame(gameId)!;
  }

  /**
   * Get game by ID
   */
  getGame(gameId: string): Game | null {
    const row = this.db
      .prepare('SELECT * FROM games WHERE id = ?')
      .get(gameId) as any;

    if (!row) return null;

    const players = this.getGamePlayers(gameId);
    const npcs = this.getGameNPCs(gameId);

    return {
      id: row.id,
      title: row.title,
      description: row.description,
      creatorId: row.creator_id,
      status: row.status,
      players,
      npcs,
      currentScene: row.current_scene,
      gameState: JSON.parse(row.game_state),
      createdAt: new Date(row.created_at * 1000),
      updatedAt: new Date(row.updated_at * 1000),
      lastActivityAt: new Date(row.last_activity_at * 1000),
    };
  }

  /**
   * Get all games
   */
  getAllGames(): Game[] {
    const rows = this.db
      .prepare('SELECT * FROM games ORDER BY last_activity_at DESC')
      .all() as any[];

    return rows.map(row => this.getGame(row.id)!).filter(Boolean);
  }

  /**
   * Update game state
   */
  updateGameState(gameId: string, updates: Partial<Game['gameState']>) {
    const game = this.getGame(gameId);
    if (!game) throw new Error('Game not found');

    const newState = { ...game.gameState, ...updates };
    const now = Math.floor(Date.now() / 1000);

    this.db
      .prepare('UPDATE games SET game_state = ?, updated_at = ?, last_activity_at = ? WHERE id = ?')
      .run(JSON.stringify(newState), now, now, gameId);
  }

  /**
   * Update current scene
   */
  updateCurrentScene(gameId: string, scene: string) {
    const now = Math.floor(Date.now() / 1000);

    this.db
      .prepare('UPDATE games SET current_scene = ?, updated_at = ?, last_activity_at = ? WHERE id = ?')
      .run(scene, now, now, gameId);
  }

  // ============================================================================
  // PLAYER MANAGEMENT
  // ============================================================================

  /**
   * Add player to game
   */
  addPlayerToGame(gameId: string, userId: string, characterId: string) {
    const now = Math.floor(Date.now() / 1000);

    this.db
      .prepare(
        `INSERT OR REPLACE INTO game_players (game_id, user_id, character_id, joined_at)
         VALUES (?, ?, ?, ?)`
      )
      .run(gameId, userId, characterId, now);

    console.log(`✓ Player ${userId} joined game ${gameId}`);
  }

  /**
   * Get game players
   */
  getGamePlayers(gameId: string) {
    const rows = this.db
      .prepare('SELECT * FROM game_players WHERE game_id = ?')
      .all(gameId) as any[];

    return rows.map(row => ({
      userId: row.user_id,
      characterId: row.character_id,
      joinedAt: new Date(row.joined_at * 1000),
      isActive: Boolean(row.is_active),
    }));
  }

  // ============================================================================
  // NPC MANAGEMENT
  // ============================================================================

  /**
   * Spawn an NPC in the game
   */
  async spawnNPC(gameId: string, config: {
    name: string;
    shortName: string;
    description: string;
    personality: string;
    systemPrompt: string;
    isHostile?: boolean;
  }): Promise<NPC> {
    const npcId = uuidv4();
    const now = Math.floor(Date.now() / 1000);

    // Spawn in Player2
    const player2Id = await this.player2Service.spawnNPC({
      name: config.name,
      short_name: config.shortName,
      character_description: config.description,
      system_prompt: config.systemPrompt,
    });

    // Save to database
    this.db
      .prepare(
        `INSERT INTO npcs (id, game_id, name, short_name, description, personality, player2_id, system_prompt, is_hostile, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        npcId,
        gameId,
        config.name,
        config.shortName,
        config.description,
        config.personality,
        player2Id,
        config.systemPrompt,
        config.isHostile ? 1 : 0,
        now
      );

    // Register with Player2 service
    this.player2Service.registerNPC(npcId, player2Id);

    console.log(`✓ Spawned NPC: ${config.name} (${npcId})`);

    return {
      id: npcId,
      gameId,
      name: config.name,
      shortName: config.shortName,
      description: config.description,
      personality: config.personality,
      player2Id,
      systemPrompt: config.systemPrompt,
      isHostile: config.isHostile || false,
      createdAt: new Date(now * 1000),
    };
  }

  /**
   * Get NPCs for a game
   */
  getGameNPCs(gameId: string): NPC[] {
    const rows = this.db
      .prepare('SELECT * FROM npcs WHERE game_id = ?')
      .all(gameId) as any[];

    return rows.map(row => ({
      id: row.id,
      gameId: row.game_id,
      name: row.name,
      shortName: row.short_name,
      description: row.description,
      personality: row.personality,
      player2Id: row.player2_id,
      systemPrompt: row.system_prompt,
      stats: row.stats ? JSON.parse(row.stats) : undefined,
      currentHp: row.current_hp,
      maxHp: row.max_hp,
      isHostile: Boolean(row.is_hostile),
      faction: row.faction,
      createdAt: new Date(row.created_at * 1000),
    }));
  }

  /**
   * Send message to NPC
   */
  async sendMessageToNPC(
    npcId: string,
    senderName: string,
    message: string,
    gameStateInfo?: string
  ) {
    const npc = this.db
      .prepare('SELECT * FROM npcs WHERE id = ?')
      .get(npcId) as any;

    if (!npc || !npc.player2_id) {
      throw new Error('NPC not found or not initialized');
    }

    await this.player2Service.sendMessage(npc.player2_id, {
      sender_name: senderName,
      sender_message: message,
      game_state_info: gameStateInfo,
    });
  }

  // ============================================================================
  // CHAT & MESSAGES
  // ============================================================================

  /**
   * Add a chat message
   */
  addChatMessage(message: Omit<ChatMessage, 'id' | 'timestamp'>): ChatMessage {
    const messageId = uuidv4();
    const now = Math.floor(Date.now() / 1000);

    this.db
      .prepare(
        `INSERT INTO chat_messages (id, game_id, type, sender_id, sender_name, content, dice_roll, action_result, timestamp)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        messageId,
        message.gameId,
        message.type,
        message.senderId || null,
        message.senderName,
        message.content,
        message.diceRoll ? JSON.stringify(message.diceRoll) : null,
        message.actionResult ? JSON.stringify(message.actionResult) : null,
        now
      );

    // Update last activity
    this.db
      .prepare('UPDATE games SET last_activity_at = ? WHERE id = ?')
      .run(now, message.gameId);

    return {
      id: messageId,
      ...message,
      timestamp: new Date(now * 1000),
    };
  }

  /**
   * Get chat history for a game
   */
  getChatHistory(gameId: string, limit: number = 100): ChatMessage[] {
    const rows = this.db
      .prepare(
        `SELECT * FROM chat_messages
         WHERE game_id = ?
         ORDER BY timestamp DESC
         LIMIT ?`
      )
      .all(gameId, limit) as any[];

    return rows.reverse().map(row => ({
      id: row.id,
      gameId: row.game_id,
      type: row.type,
      senderId: row.sender_id,
      senderName: row.sender_name,
      content: row.content,
      diceRoll: row.dice_roll ? JSON.parse(row.dice_roll) : undefined,
      actionResult: row.action_result ? JSON.parse(row.action_result) : undefined,
      timestamp: new Date(row.timestamp * 1000),
    }));
  }

  // ============================================================================
  // AI ORCHESTRATION
  // ============================================================================

  /**
   * Generate opening scene for a new game
   */
  async generateOpeningScene(gameId: string) {
    const game = this.getGame(gameId);
    if (!game) return;

    try {
      const scene = await this.claudeService.generateNarration(
        `This is the beginning of a new tabletop RPG adventure titled "${game.title}". ${game.description}`,
        'The adventure begins',
        game.gameState
      );

      this.updateCurrentScene(gameId, scene);

      this.addChatMessage({
        gameId,
        type: 'gm-narration',
        senderName: 'Game Master',
        content: scene,
      });

      console.log(`✓ Generated opening scene for game ${gameId}`);
    } catch (error: any) {
      console.error('Error generating opening scene:', error.message);
    }
  }

  /**
   * Process a player action
   */
  async processPlayerAction(action: PlayerAction): Promise<void> {
    const game = this.getGame(action.gameId);
    if (!game) throw new Error('Game not found');

    // Add player message to chat
    this.addChatMessage({
      gameId: action.gameId,
      type: 'player-action',
      senderId: action.userId,
      senderName: action.userId, // TODO: Get actual character name
      content: action.content,
    });

    // Get context
    const recentHistory = this.getChatHistory(action.gameId, 20);
    const context = recentHistory.map(msg => `${msg.senderName}: ${msg.content}`).join('\n');

    // AI makes a ruling and generates narration
    try {
      const ruling = await this.claudeService.makeRuling(
        action.content,
        context,
        game.gameState
      );

      let narration: string;

      if (ruling.allowed) {
        narration = await this.claudeService.generateNarration(
          context,
          action.content,
          game.gameState
        );
      } else {
        narration = `The Game Master considers your action but decides: ${ruling.reasoning}`;
      }

      // Add GM narration
      this.addChatMessage({
        gameId: action.gameId,
        type: 'gm-narration',
        senderName: 'Game Master',
        content: narration,
        actionResult: {
          action: action.content,
          success: ruling.allowed,
          description: ruling.reasoning,
          effects: ruling.consequences ? [ruling.consequences] : undefined,
        },
      });

      // Update scene
      this.updateCurrentScene(action.gameId, narration);
    } catch (error: any) {
      console.error('Error processing player action:', error.message);

      // Fallback
      this.addChatMessage({
        gameId: action.gameId,
        type: 'system',
        senderName: 'System',
        content: 'The Game Master is momentarily distracted...',
      });
    }
  }

  /**
   * Roll dice
   */
  rollDice(notation: string): DiceRoll {
    // Parse notation like "2d6+3"
    const match = notation.match(/(\d+)d(\d+)([+-]\d+)?/i);

    if (!match) {
      throw new Error(`Invalid dice notation: ${notation}`);
    }

    const count = parseInt(match[1]);
    const sides = parseInt(match[2]);
    const modifier = match[3] ? parseInt(match[3]) : 0;

    const results: number[] = [];
    for (let i = 0; i < count; i++) {
      results.push(Math.floor(Math.random() * sides) + 1);
    }

    const sum = results.reduce((a, b) => a + b, 0);
    const total = sum + modifier;

    return {
      notation,
      results,
      total,
      modifier: modifier !== 0 ? modifier : undefined,
    };
  }
}

// Singleton instance
let gameService: GameService | null = null;

export function getGameService(): GameService {
  if (!gameService) {
    gameService = new GameService();
  }
  return gameService;
}
