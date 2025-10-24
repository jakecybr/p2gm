import { Server as SocketIOServer, Socket } from 'socket.io';
import type { Server } from 'http';
import { getGameService } from './services/game.service';
import { getPlayer2Service } from './services/player2.service';
import type { ClientEvent, ServerEvent, PlayerAction } from '@p2gm/shared';

export function initializeWebSocket(httpServer: Server) {
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: '*', // Configure based on your needs
      methods: ['GET', 'POST'],
    },
  });

  const gameService = getGameService();
  const player2Service = getPlayer2Service();

  // Track connected clients by game
  const gameRooms = new Map<string, Set<string>>();

  io.on('connection', (socket: Socket) => {
    console.log(`Client connected: ${socket.id}`);

    // Join a game room
    socket.on('game:join', (data: { gameId: string; userId: string }) => {
      const { gameId, userId } = data;

      socket.join(`game:${gameId}`);

      if (!gameRooms.has(gameId)) {
        gameRooms.set(gameId, new Set());
      }
      gameRooms.get(gameId)!.add(socket.id);

      console.log(`User ${userId} joined game ${gameId}`);

      // Send current game state
      const game = gameService.getGame(gameId);
      if (game) {
        socket.emit('game:update', {
          type: 'game:update',
          payload: { gameId, data: game },
          timestamp: new Date(),
        } as ServerEvent);
      }
    });

    // Leave a game room
    socket.on('game:leave', (data: { gameId: string; userId: string }) => {
      const { gameId, userId } = data;

      socket.leave(`game:${gameId}`);

      if (gameRooms.has(gameId)) {
        gameRooms.get(gameId)!.delete(socket.id);
      }

      console.log(`User ${userId} left game ${gameId}`);
    });

    // Player action
    socket.on('game:action', async (data: PlayerAction) => {
      try {
        await gameService.processPlayerAction(data);

        // Get updated chat history
        const messages = gameService.getChatHistory(data.gameId, 10);
        const latestMessage = messages[messages.length - 1];

        // Broadcast to all clients in the game
        io.to(`game:${data.gameId}`).emit('chat:message', {
          type: 'chat:message',
          payload: latestMessage,
          timestamp: new Date(),
        } as ServerEvent);
      } catch (error: any) {
        console.error('Error processing player action:', error);
        socket.emit('error', {
          type: 'error',
          payload: { message: error.message },
          timestamp: new Date(),
        } as ServerEvent);
      }
    });

    // Chat message
    socket.on('chat:send', async (data: { gameId: string; content: string; userId: string }) => {
      try {
        const message = gameService.addChatMessage({
          gameId: data.gameId,
          type: 'player-action',
          senderId: data.userId,
          senderName: data.userId,
          content: data.content,
        });

        // Broadcast to all clients in the game
        io.to(`game:${data.gameId}`).emit('chat:message', {
          type: 'chat:message',
          payload: message,
          timestamp: new Date(),
        } as ServerEvent);
      } catch (error: any) {
        console.error('Error sending chat message:', error);
        socket.emit('error', {
          type: 'error',
          payload: { message: error.message },
          timestamp: new Date(),
        } as ServerEvent);
      }
    });

    // Dice roll
    socket.on('dice:roll', (data: { gameId: string; notation: string; purpose?: string; userId: string }) => {
      try {
        const roll = gameService.rollDice(data.notation);

        const message = gameService.addChatMessage({
          gameId: data.gameId,
          type: 'dice-roll',
          senderId: data.userId,
          senderName: data.userId,
          content: `${data.purpose || 'Rolled'}: ${data.notation}`,
          diceRoll: { ...roll, purpose: data.purpose },
        });

        // Broadcast to all clients in the game
        io.to(`game:${data.gameId}`).emit('chat:message', {
          type: 'chat:message',
          payload: message,
          timestamp: new Date(),
        } as ServerEvent);
      } catch (error: any) {
        console.error('Error rolling dice:', error);
        socket.emit('error', {
          type: 'error',
          payload: { message: error.message },
          timestamp: new Date(),
        } as ServerEvent);
      }
    });

    socket.on('disconnect', () => {
      console.log(`Client disconnected: ${socket.id}`);

      // Clean up game rooms
      gameRooms.forEach((clients, gameId) => {
        clients.delete(socket.id);
        if (clients.size === 0) {
          gameRooms.delete(gameId);
        }
      });
    });
  });

  // Listen for Player2 NPC responses
  startNPCResponseListener(io);

  console.log('✓ WebSocket server initialized');

  return io;
}

/**
 * Listen for NPC responses from Player2 and broadcast to relevant games
 */
async function startNPCResponseListener(io: SocketIOServer) {
  const player2Service = getPlayer2Service();
  const gameService = getGameService();

  try {
    // Check if Player2 is available
    const isHealthy = await player2Service.checkHealth();
    if (!isHealthy) {
      console.warn('⚠ Player2 app not running - NPC responses disabled');
      return;
    }

    console.log('✓ Starting Player2 NPC response listener...');

    // Start streaming responses
    for await (const response of player2Service.streamResponses()) {
      if (response.error) {
        console.error('NPC response error:', response.error);
        continue;
      }

      // Find the NPC and game
      const db = getGameService()['db'];
      const npc = db
        .prepare('SELECT * FROM npcs WHERE player2_id = ?')
        .get(response.npcId) as any;

      if (!npc) {
        console.warn(`NPC not found for Player2 ID: ${response.npcId}`);
        continue;
      }

      // Add NPC message to chat
      const message = gameService.addChatMessage({
        gameId: npc.game_id,
        type: 'npc-speech',
        senderId: npc.id,
        senderName: npc.name,
        content: response.message,
      });

      // Broadcast to game room
      io.to(`game:${npc.game_id}`).emit('chat:message', {
        type: 'chat:message',
        payload: message,
        timestamp: new Date(),
      });

      io.to(`game:${npc.game_id}`).emit('npc:response', {
        type: 'npc:response',
        payload: { npcId: npc.id, message: response.message },
        timestamp: new Date(),
      });

      console.log(`NPC ${npc.name} responded in game ${npc.game_id}`);
    }
  } catch (error: any) {
    console.error('Error in NPC response listener:', error.message);
    // Retry after 5 seconds
    setTimeout(() => startNPCResponseListener(io), 5000);
  }
}
