import { useEffect, useCallback } from 'react';
import { useStore } from './store/useStore';
import { api } from './api/client';
import { useWebSocket } from './hooks/useWebSocket';
import type { ServerEvent } from '@p2gm/shared';

// Components
import UserSelect from './components/UserSelect';
import GameBrowser from './components/GameBrowser';
import GameSession from './components/GameSession';
import CharacterSelect from './components/CharacterSelect';

function App() {
  const { view, setView, currentUser, setUsers, setGames, addChatMessage, setCurrentGame } =
    useStore();

  // Handle WebSocket messages
  const handleWebSocketMessage = useCallback(
    (event: ServerEvent) => {
      switch (event.type) {
        case 'chat:message':
          addChatMessage(event.payload);
          break;
        case 'game:update':
          setCurrentGame(event.payload.data);
          break;
        case 'error':
          console.error('Server error:', event.payload);
          break;
      }
    },
    [addChatMessage, setCurrentGame]
  );

  // Initialize WebSocket
  useWebSocket(handleWebSocketMessage);

  // Load initial data
  useEffect(() => {
    const loadData = async () => {
      try {
        const users = await api.users.getAll();
        setUsers(users);

        const games = await api.games.getAll();
        setGames(games);
      } catch (error) {
        console.error('Failed to load initial data:', error);
      }
    };

    loadData();
  }, [setUsers, setGames]);

  // Auto-advance to game browser when user is selected
  useEffect(() => {
    if (currentUser && view === 'user-select') {
      setView('game-browser');
    }
  }, [currentUser, view, setView]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
      <header className="bg-gray-800 border-b border-gray-700 shadow-lg">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <h1 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-600">
                🎲 P2GM
              </h1>
              <p className="text-gray-400 hidden sm:block">AI-Powered Multiplayer TTRPG</p>
            </div>

            {currentUser && (
              <div className="flex items-center space-x-4">
                <span className="text-gray-300">
                  Playing as: <span className="font-semibold">{currentUser.displayName}</span>
                </span>
                <button
                  onClick={() => {
                    setView('user-select');
                    window.location.reload();
                  }}
                  className="px-3 py-1 text-sm bg-gray-700 hover:bg-gray-600 rounded transition"
                >
                  Switch User
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {view === 'user-select' && <UserSelect />}
        {view === 'game-browser' && <GameBrowser />}
        {view === 'character-select' && <CharacterSelect />}
        {view === 'game-session' && <GameSession />}
      </main>
    </div>
  );
}

export default App;
