import { useState, useEffect } from 'react';
import { useStore } from '../store/useStore';
import { api } from '../api/client';

export default function GameBrowser() {
  const { games, setGames, currentUser, setView, setCurrentGame } = useStore();
  const [showCreateGame, setShowCreateGame] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    const loadGames = async () => {
      try {
        const loadedGames = await api.games.getAll();
        setGames(loadedGames);
      } catch (error) {
        console.error('Failed to load games:', error);
      }
    };

    loadGames();
    const interval = setInterval(loadGames, 5000); // Refresh every 5 seconds

    return () => clearInterval(interval);
  }, [setGames]);

  const handleCreateGame = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle || !currentUser) return;

    setIsCreating(true);
    try {
      const game = await api.games.create(newTitle, newDescription, currentUser.id);
      setGames([...games, game]);
      setNewTitle('');
      setNewDescription('');
      setShowCreateGame(false);
    } catch (error) {
      console.error('Failed to create game:', error);
      alert('Failed to create game');
    } finally {
      setIsCreating(false);
    }
  };

  const handleJoinGame = (game: any) => {
    setCurrentGame(game);
    setView('character-select');
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-500';
      case 'paused':
        return 'bg-yellow-500';
      case 'setup':
        return 'bg-blue-500';
      default:
        return 'bg-gray-500';
    }
  };

  const formatDate = (date: Date | string) => {
    const d = new Date(date);
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    const minutes = Math.floor(diff / 60000);

    if (minutes < 1) return 'just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (minutes < 1440) return `${Math.floor(minutes / 60)}h ago`;
    return `${Math.floor(minutes / 1440)}d ago`;
  };

  return (
    <div className="max-w-6xl mx-auto">
      <div className="bg-gray-800 rounded-lg shadow-xl p-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h2 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-600">
              Game Browser
            </h2>
            <p className="text-gray-400 mt-1">Join an ongoing adventure or start a new one</p>
          </div>

          {!showCreateGame && (
            <button
              onClick={() => setShowCreateGame(true)}
              className="px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 rounded-lg font-semibold transition"
            >
              + New Game
            </button>
          )}
        </div>

        {showCreateGame && (
          <form onSubmit={handleCreateGame} className="mb-8 p-6 bg-gray-700 rounded-lg">
            <h3 className="text-xl font-semibold mb-4">Create New Game</h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Game Title</label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full px-4 py-2 bg-gray-600 border border-gray-500 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="The Quest for the Ancient Relic"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Description</label>
                <textarea
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  className="w-full px-4 py-2 bg-gray-600 border border-gray-500 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="A mysterious artifact has been discovered in the ruins of an ancient civilization..."
                  rows={3}
                />
              </div>

              <div className="flex space-x-3">
                <button
                  type="submit"
                  disabled={isCreating}
                  className="flex-1 py-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 rounded-lg font-semibold transition disabled:opacity-50"
                >
                  {isCreating ? 'Creating...' : 'Create Game'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowCreateGame(false)}
                  className="flex-1 py-2 bg-gray-600 hover:bg-gray-500 rounded-lg font-semibold transition"
                >
                  Cancel
                </button>
              </div>
            </div>
          </form>
        )}

        <div className="space-y-4">
          {games.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <p className="text-xl mb-2">No games yet</p>
              <p className="text-sm">Be the first to create an adventure!</p>
            </div>
          ) : (
            games.map((game) => (
              <div
                key={game.id}
                className="p-6 bg-gray-700 hover:bg-gray-650 rounded-lg transition cursor-pointer"
                onClick={() => handleJoinGame(game)}
              >
                <div className="flex justify-between items-start mb-3">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <h3 className="text-xl font-semibold text-white">{game.title}</h3>
                      <span className={`px-2 py-1 ${getStatusColor(game.status)} text-xs rounded-full`}>
                        {game.status}
                      </span>
                    </div>
                    <p className="text-gray-400 text-sm">{game.description}</p>
                  </div>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleJoinGame(game);
                    }}
                    className="ml-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg font-semibold transition whitespace-nowrap"
                  >
                    Join Game
                  </button>
                </div>

                <div className="flex items-center space-x-6 text-sm text-gray-400">
                  <span>👥 {game.players.length} players</span>
                  <span>🤖 {game.npcs.length} NPCs</span>
                  <span>🕐 {formatDate(game.lastActivityAt)}</span>
                </div>

                {game.currentScene && (
                  <div className="mt-3 p-3 bg-gray-600 rounded text-sm text-gray-300 italic">
                    "{game.currentScene.slice(0, 150)}..."
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
