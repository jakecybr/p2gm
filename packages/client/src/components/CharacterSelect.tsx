import { useState, useEffect } from 'react';
import { useStore } from '../store/useStore';
import { api } from '../api/client';

export default function CharacterSelect() {
  const {
    currentUser,
    characters,
    setCharacters,
    selectedCharacter,
    setSelectedCharacter,
    currentGame,
    setView,
    setChatMessages,
  } = useStore();

  const [showCreateCharacter, setShowCreateCharacter] = useState(false);
  const [newCharacter, setNewCharacter] = useState({
    name: '',
    race: 'Human',
    class: 'Fighter',
    background: '',
    personality: '',
  });
  const [stats, setStats] = useState<any>(null);
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    if (currentUser) {
      loadCharacters();
    }
  }, [currentUser]);

  const loadCharacters = async () => {
    if (!currentUser) return;

    try {
      const loadedCharacters = await api.characters.getByUserId(currentUser.id);
      setCharacters(loadedCharacters);
    } catch (error) {
      console.error('Failed to load characters:', error);
    }
  };

  const handleGenerateStats = async () => {
    try {
      const generatedStats = await api.characters.generateStats();
      setStats(generatedStats);
    } catch (error) {
      console.error('Failed to generate stats:', error);
    }
  };

  const handleCreateCharacter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !stats) return;

    setIsCreating(true);
    try {
      const character = await api.characters.create({
        userId: currentUser.id,
        ...newCharacter,
        stats,
      });

      setCharacters([...characters, character]);
      setShowCreateCharacter(false);
      setNewCharacter({
        name: '',
        race: 'Human',
        class: 'Fighter',
        background: '',
        personality: '',
      });
      setStats(null);
    } catch (error) {
      console.error('Failed to create character:', error);
      alert('Failed to create character');
    } finally {
      setIsCreating(false);
    }
  };

  const handleSelectCharacter = async (character: any) => {
    if (!currentGame || !currentUser) return;

    try {
      await api.games.join(currentGame.id, currentUser.id, character.id);
      setSelectedCharacter(character);

      // Load chat history
      const history = await api.games.getChatHistory(currentGame.id);
      setChatMessages(history);

      setView('game-session');
    } catch (error) {
      console.error('Failed to join game:', error);
      alert('Failed to join game with this character');
    }
  };

  const getStatModifier = (stat: number) => {
    const mod = Math.floor((stat - 10) / 2);
    return mod >= 0 ? `+${mod}` : `${mod}`;
  };

  return (
    <div className="max-w-6xl mx-auto">
      <div className="bg-gray-800 rounded-lg shadow-xl p-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h2 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-600">
              Select Character
            </h2>
            <p className="text-gray-400 mt-1">Choose a character to join: {currentGame?.title}</p>
          </div>

          <div className="flex space-x-3">
            {!showCreateCharacter && (
              <button
                onClick={() => setShowCreateCharacter(true)}
                className="px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 rounded-lg font-semibold transition"
              >
                + New Character
              </button>
            )}

            <button
              onClick={() => setView('game-browser')}
              className="px-6 py-3 bg-gray-700 hover:bg-gray-600 rounded-lg font-semibold transition"
            >
              ← Back
            </button>
          </div>
        </div>

        {showCreateCharacter && (
          <form onSubmit={handleCreateCharacter} className="mb-8 p-6 bg-gray-700 rounded-lg">
            <h3 className="text-xl font-semibold mb-4">Create New Character</h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium mb-2">Name</label>
                <input
                  type="text"
                  value={newCharacter.name}
                  onChange={(e) => setNewCharacter({ ...newCharacter, name: e.target.value })}
                  className="w-full px-4 py-2 bg-gray-600 border border-gray-500 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Race</label>
                <select
                  value={newCharacter.race}
                  onChange={(e) => setNewCharacter({ ...newCharacter, race: e.target.value })}
                  className="w-full px-4 py-2 bg-gray-600 border border-gray-500 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option>Human</option>
                  <option>Elf</option>
                  <option>Dwarf</option>
                  <option>Halfling</option>
                  <option>Dragonborn</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Class</label>
                <select
                  value={newCharacter.class}
                  onChange={(e) => setNewCharacter({ ...newCharacter, class: e.target.value })}
                  className="w-full px-4 py-2 bg-gray-600 border border-gray-500 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option>Fighter</option>
                  <option>Wizard</option>
                  <option>Rogue</option>
                  <option>Cleric</option>
                  <option>Ranger</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Stats</label>
                <button
                  type="button"
                  onClick={handleGenerateStats}
                  className="w-full px-4 py-2 bg-purple-600 hover:bg-purple-700 rounded-lg font-semibold transition"
                >
                  {stats ? 'Re-roll Stats' : 'Generate Stats'}
                </button>
              </div>
            </div>

            {stats && (
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 mb-4 p-4 bg-gray-600 rounded">
                {Object.entries(stats).map(([key, value]: [string, any]) => (
                  <div key={key} className="text-center">
                    <div className="text-xs text-gray-400 uppercase">{key.slice(0, 3)}</div>
                    <div className="text-2xl font-bold">{value}</div>
                    <div className="text-sm text-blue-400">{getStatModifier(value)}</div>
                  </div>
                ))}
              </div>
            )}

            <div className="flex space-x-3">
              <button
                type="submit"
                disabled={isCreating || !stats}
                className="flex-1 py-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 rounded-lg font-semibold transition disabled:opacity-50"
              >
                {isCreating ? 'Creating...' : 'Create Character'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowCreateCharacter(false);
                  setStats(null);
                }}
                className="flex-1 py-2 bg-gray-600 hover:bg-gray-500 rounded-lg font-semibold transition"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {characters.length === 0 ? (
            <div className="col-span-2 text-center py-12 text-gray-400">
              <p className="text-xl mb-2">No characters yet</p>
              <p className="text-sm">Create your first character to begin!</p>
            </div>
          ) : (
            characters.map((character) => (
              <div
                key={character.id}
                className="p-6 bg-gray-700 hover:bg-gray-650 rounded-lg transition cursor-pointer"
                onClick={() => handleSelectCharacter(character)}
              >
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-xl font-semibold">{character.name}</h3>
                    <p className="text-gray-400">
                      Level {character.level} {character.race} {character.class}
                    </p>
                  </div>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSelectCharacter(character);
                    }}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg font-semibold transition"
                  >
                    Select
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2 text-sm">
                  {Object.entries(character.stats).map(([key, value]: [string, any]) => (
                    <div key={key} className="text-center p-2 bg-gray-600 rounded">
                      <div className="text-xs text-gray-400 uppercase">{key.slice(0, 3)}</div>
                      <div className="font-bold">{value}</div>
                    </div>
                  ))}
                </div>

                <div className="mt-4 text-sm text-gray-400">
                  HP: {character.currentHp}/{character.maxHp} | XP: {character.experience}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
