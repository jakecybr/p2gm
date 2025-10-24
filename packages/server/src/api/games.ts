import { Router } from 'express';
import { getGameService } from '../services/game.service';
import type { PlayerAction } from '@p2gm/shared';

const router = Router();
const gameService = getGameService();

// Get all games
router.get('/', (req, res) => {
  try {
    const games = gameService.getAllGames();
    res.json(games);
  } catch (error: any) {
    console.error('Error getting games:', error);
    res.status(500).json({ error: error.message });
  }
});

// Create a new game
router.post('/', (req, res) => {
  try {
    const { title, description, creatorId } = req.body;

    if (!title || !creatorId) {
      return res.status(400).json({ error: 'Title and creatorId are required' });
    }

    const game = gameService.createGame(title, description, creatorId);
    res.status(201).json(game);
  } catch (error: any) {
    console.error('Error creating game:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get a specific game
router.get('/:id', (req, res) => {
  try {
    const game = gameService.getGame(req.params.id);

    if (!game) {
      return res.status(404).json({ error: 'Game not found' });
    }

    res.json(game);
  } catch (error: any) {
    console.error('Error getting game:', error);
    res.status(500).json({ error: error.message });
  }
});

// Join a game
router.post('/:id/join', (req, res) => {
  try {
    const { userId, characterId } = req.body;

    if (!userId || !characterId) {
      return res.status(400).json({ error: 'userId and characterId are required' });
    }

    gameService.addPlayerToGame(req.params.id, userId, characterId);
    const game = gameService.getGame(req.params.id);

    res.json(game);
  } catch (error: any) {
    console.error('Error joining game:', error);
    res.status(500).json({ error: error.message });
  }
});

// Submit a player action
router.post('/:id/action', async (req, res) => {
  try {
    const { userId, characterId, content, actionType, target } = req.body;

    if (!userId || !content) {
      return res.status(400).json({ error: 'userId and content are required' });
    }

    const action: PlayerAction = {
      gameId: req.params.id,
      characterId,
      userId,
      actionType: actionType || 'chat',
      content,
      target,
      timestamp: new Date(),
    };

    await gameService.processPlayerAction(action);
    res.json({ success: true });
  } catch (error: any) {
    console.error('Error processing action:', error);
    res.status(500).json({ error: error.message });
  }
});

// Roll dice
router.post('/:id/roll', (req, res) => {
  try {
    const { notation, purpose, userId } = req.body;

    if (!notation) {
      return res.status(400).json({ error: 'notation is required' });
    }

    const roll = gameService.rollDice(notation);

    // Add to chat
    gameService.addChatMessage({
      gameId: req.params.id,
      type: 'dice-roll',
      senderId: userId,
      senderName: userId || 'Player',
      content: `${purpose || 'Rolled'}: ${notation}`,
      diceRoll: { ...roll, purpose },
    });

    res.json(roll);
  } catch (error: any) {
    console.error('Error rolling dice:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get chat history
router.get('/:id/chat', (req, res) => {
  try {
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 100;
    const messages = gameService.getChatHistory(req.params.id, limit);

    res.json(messages);
  } catch (error: any) {
    console.error('Error getting chat history:', error);
    res.status(500).json({ error: error.message });
  }
});

// Spawn an NPC
router.post('/:id/npcs', async (req, res) => {
  try {
    const { name, shortName, description, personality, systemPrompt, isHostile } = req.body;

    if (!name || !description || !systemPrompt) {
      return res.status(400).json({ error: 'name, description, and systemPrompt are required' });
    }

    const npc = await gameService.spawnNPC(req.params.id, {
      name,
      shortName: shortName || name,
      description,
      personality: personality || description,
      systemPrompt,
      isHostile,
    });

    res.status(201).json(npc);
  } catch (error: any) {
    console.error('Error spawning NPC:', error);
    res.status(500).json({ error: error.message });
  }
});

// Send message to NPC
router.post('/:id/npcs/:npcId/message', async (req, res) => {
  try {
    const { senderName, message, gameStateInfo } = req.body;

    if (!senderName || !message) {
      return res.status(400).json({ error: 'senderName and message are required' });
    }

    await gameService.sendMessageToNPC(req.params.npcId, senderName, message, gameStateInfo);

    res.json({ success: true });
  } catch (error: any) {
    console.error('Error sending message to NPC:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
