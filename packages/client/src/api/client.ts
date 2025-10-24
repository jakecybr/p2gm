import type { Game, Character, User, ChatMessage, DiceRoll } from '@p2gm/shared';

const API_BASE = '/api';

export const api = {
  // Users
  users: {
    getAll: async (): Promise<User[]> => {
      const res = await fetch(`${API_BASE}/users`);
      if (!res.ok) throw new Error('Failed to fetch users');
      return res.json();
    },

    create: async (username: string, displayName: string): Promise<User> => {
      const res = await fetch(`${API_BASE}/users`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, displayName }),
      });
      if (!res.ok) throw new Error('Failed to create user');
      return res.json();
    },

    getById: async (id: string): Promise<User> => {
      const res = await fetch(`${API_BASE}/users/${id}`);
      if (!res.ok) throw new Error('Failed to fetch user');
      return res.json();
    },
  },

  // Characters
  characters: {
    getByUserId: async (userId: string): Promise<Character[]> => {
      const res = await fetch(`${API_BASE}/characters?userId=${userId}`);
      if (!res.ok) throw new Error('Failed to fetch characters');
      return res.json();
    },

    create: async (data: {
      userId: string;
      name: string;
      race: string;
      class: string;
      stats: any;
      background?: string;
      personality?: string;
      goals?: string;
    }): Promise<Character> => {
      const res = await fetch(`${API_BASE}/characters`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Failed to create character');
      return res.json();
    },

    generateStats: async () => {
      const res = await fetch(`${API_BASE}/characters/generate-stats`);
      if (!res.ok) throw new Error('Failed to generate stats');
      return res.json();
    },

    update: async (id: string, updates: Partial<Character>): Promise<Character> => {
      const res = await fetch(`${API_BASE}/characters/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });
      if (!res.ok) throw new Error('Failed to update character');
      return res.json();
    },
  },

  // Games
  games: {
    getAll: async (): Promise<Game[]> => {
      const res = await fetch(`${API_BASE}/games`);
      if (!res.ok) throw new Error('Failed to fetch games');
      return res.json();
    },

    create: async (title: string, description: string, creatorId: string): Promise<Game> => {
      const res = await fetch(`${API_BASE}/games`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, description, creatorId }),
      });
      if (!res.ok) throw new Error('Failed to create game');
      return res.json();
    },

    getById: async (id: string): Promise<Game> => {
      const res = await fetch(`${API_BASE}/games/${id}`);
      if (!res.ok) throw new Error('Failed to fetch game');
      return res.json();
    },

    join: async (gameId: string, userId: string, characterId: string): Promise<Game> => {
      const res = await fetch(`${API_BASE}/games/${gameId}/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, characterId }),
      });
      if (!res.ok) throw new Error('Failed to join game');
      return res.json();
    },

    getChatHistory: async (gameId: string, limit: number = 100): Promise<ChatMessage[]> => {
      const res = await fetch(`${API_BASE}/games/${gameId}/chat?limit=${limit}`);
      if (!res.ok) throw new Error('Failed to fetch chat history');
      return res.json();
    },

    roll: async (gameId: string, notation: string, purpose?: string, userId?: string): Promise<DiceRoll> => {
      const res = await fetch(`${API_BASE}/games/${gameId}/roll`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notation, purpose, userId }),
      });
      if (!res.ok) throw new Error('Failed to roll dice');
      return res.json();
    },
  },
};
