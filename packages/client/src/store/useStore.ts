import { create } from 'zustand';
import type { User, Character, Game, ChatMessage } from '@p2gm/shared';

interface AppStore {
  // Current user
  currentUser: User | null;
  setCurrentUser: (user: User | null) => void;

  // Users
  users: User[];
  setUsers: (users: User[]) => void;

  // Characters
  characters: Character[];
  setCharacters: (characters: Character[]) => void;
  selectedCharacter: Character | null;
  setSelectedCharacter: (character: Character | null) => void;

  // Games
  games: Game[];
  setGames: (games: Game[]) => void;
  currentGame: Game | null;
  setCurrentGame: (game: Game | null) => void;

  // Chat
  chatMessages: ChatMessage[];
  setChatMessages: (messages: ChatMessage[]) => void;
  addChatMessage: (message: ChatMessage) => void;

  // UI State
  view: 'user-select' | 'game-browser' | 'character-select' | 'game-session';
  setView: (view: AppStore['view']) => void;
}

export const useStore = create<AppStore>((set) => ({
  // User
  currentUser: null,
  setCurrentUser: (currentUser) => set({ currentUser }),

  // Users
  users: [],
  setUsers: (users) => set({ users }),

  // Characters
  characters: [],
  setCharacters: (characters) => set({ characters }),
  selectedCharacter: null,
  setSelectedCharacter: (selectedCharacter) => set({ selectedCharacter }),

  // Games
  games: [],
  setGames: (games) => set({ games }),
  currentGame: null,
  setCurrentGame: (currentGame) => set({ currentGame }),

  // Chat
  chatMessages: [],
  setChatMessages: (chatMessages) => set({ chatMessages }),
  addChatMessage: (message) =>
    set((state) => ({
      chatMessages: [...state.chatMessages, message],
    })),

  // UI
  view: 'user-select',
  setView: (view) => set({ view }),
}));
