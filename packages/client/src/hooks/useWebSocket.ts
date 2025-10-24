import { useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import type { ServerEvent } from '@p2gm/shared';

export function useWebSocket(
  onMessage: (event: ServerEvent) => void,
  url: string = 'http://localhost:3000'
) {
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    // Connect to WebSocket
    const socket = io(url);
    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('WebSocket connected');
    });

    socket.on('disconnect', () => {
      console.log('WebSocket disconnected');
    });

    // Listen for all server events
    socket.onAny((eventName: string, data: any) => {
      console.log('WebSocket event:', eventName, data);
      onMessage(data as ServerEvent);
    });

    return () => {
      socket.close();
    };
  }, [url, onMessage]);

  return socketRef.current;
}

export function joinGame(socket: Socket | null, gameId: string, userId: string) {
  socket?.emit('game:join', { gameId, userId });
}

export function leaveGame(socket: Socket | null, gameId: string, userId: string) {
  socket?.emit('game:leave', { gameId, userId });
}

export function sendChat(socket: Socket | null, gameId: string, content: string, userId: string) {
  socket?.emit('chat:send', { gameId, content, userId });
}

export function rollDice(
  socket: Socket | null,
  gameId: string,
  notation: string,
  purpose: string | undefined,
  userId: string
) {
  socket?.emit('dice:roll', { gameId, notation, purpose, userId });
}
