import { useEffect, useRef, useState } from 'react';
import { useStore } from '../store/useStore';
import { useWebSocket, joinGame, leaveGame, sendChat, rollDice } from '../hooks/useWebSocket';
import type { ServerEvent } from '@p2gm/shared';

export default function GameSession() {
  const {
    currentGame,
    currentUser,
    selectedCharacter,
    chatMessages,
    setChatMessages,
    addChatMessage,
    setView,
  } = useStore();

  const [message, setMessage] = useState('');
  const [diceNotation, setDiceNotation] = useState('1d20');
  const [dicePurpose, setDicePurpose] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  const socket = useWebSocket((event: ServerEvent) => {
    if (event.type === 'chat:message') {
      addChatMessage(event.payload);
    }
  });

  useEffect(() => {
    if (socket && currentGame && currentUser) {
      joinGame(socket, currentGame.id, currentUser.id);

      return () => {
        leaveGame(socket, currentGame.id, currentUser.id);
      };
    }
  }, [socket, currentGame, currentUser]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim() || !socket || !currentGame || !currentUser) return;

    sendChat(socket, currentGame.id, message, currentUser.id);
    setMessage('');
  };

  const handleRollDice = () => {
    if (!socket || !currentGame || !currentUser) return;

    rollDice(socket, currentGame.id, diceNotation, dicePurpose || undefined, currentUser.id);
    setDicePurpose('');
  };

  const getMessageColor = (type: string) => {
    switch (type) {
      case 'gm-narration':
        return 'bg-purple-900/30 border-purple-500/50';
      case 'npc-speech':
        return 'bg-blue-900/30 border-blue-500/50';
      case 'player-action':
        return 'bg-gray-700 border-gray-600';
      case 'dice-roll':
        return 'bg-green-900/30 border-green-500/50';
      case 'system':
        return 'bg-yellow-900/30 border-yellow-500/50';
      default:
        return 'bg-gray-700 border-gray-600';
    }
  };

  const getMessageIcon = (type: string) => {
    switch (type) {
      case 'gm-narration':
        return '🎭';
      case 'npc-speech':
        return '🤖';
      case 'player-action':
        return '👤';
      case 'dice-roll':
        return '🎲';
      case 'system':
        return '⚙️';
      default:
        return '💬';
    }
  };

  if (!currentGame) {
    return <div>No game selected</div>;
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Main Game Area */}
        <div className="lg:col-span-3 space-y-6">
          {/* Game Header */}
          <div className="bg-gray-800 rounded-lg shadow-xl p-6">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold">{currentGame.title}</h2>
                <p className="text-gray-400 text-sm mt-1">{currentGame.description}</p>
              </div>

              <button
                onClick={() => setView('game-browser')}
                className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg font-semibold transition"
              >
                ← Leave Game
              </button>
            </div>

            {/* Current Scene */}
            {currentGame.currentScene && (
              <div className="mt-4 p-4 bg-purple-900/20 border border-purple-500/30 rounded-lg">
                <div className="flex items-start space-x-2">
                  <span className="text-2xl">🎭</span>
                  <div className="flex-1">
                    <h3 className="font-semibold text-purple-400 mb-1">Current Scene</h3>
                    <p className="text-gray-300 italic">{currentGame.currentScene}</p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Chat Messages */}
          <div className="bg-gray-800 rounded-lg shadow-xl p-6">
            <h3 className="text-xl font-semibold mb-4">Adventure Log</h3>

            <div className="space-y-3 mb-4 h-96 overflow-y-auto">
              {chatMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`p-4 rounded-lg border ${getMessageColor(msg.type)}`}
                >
                  <div className="flex items-start space-x-3">
                    <span className="text-2xl">{getMessageIcon(msg.type)}</span>
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-1">
                        <span className="font-semibold text-white">{msg.senderName}</span>
                        <span className="text-xs text-gray-500">
                          {new Date(msg.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                      <p className="text-gray-200">{msg.content}</p>

                      {msg.diceRoll && (
                        <div className="mt-2 p-2 bg-black/20 rounded inline-block">
                          <div className="flex items-center space-x-2">
                            <span className="font-mono font-bold text-green-400">
                              {msg.diceRoll.notation}
                            </span>
                            <span className="text-gray-400">=</span>
                            <span className="text-xl font-bold text-white">
                              {msg.diceRoll.total}
                            </span>
                            <span className="text-sm text-gray-400">
                              [{msg.diceRoll.results.join(', ')}]
                            </span>
                          </div>
                        </div>
                      )}

                      {msg.actionResult && (
                        <div className="mt-2 text-sm text-gray-400">
                          <span
                            className={
                              msg.actionResult.success ? 'text-green-400' : 'text-red-400'
                            }
                          >
                            {msg.actionResult.success ? '✓ Success' : '✗ Failed'}
                          </span>
                          {msg.actionResult.effects && (
                            <span className="ml-2">• {msg.actionResult.effects.join(', ')}</span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>

            {/* Message Input */}
            <form onSubmit={handleSendMessage} className="space-y-3">
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                placeholder="Describe your action..."
                rows={3}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage(e);
                  }
                }}
              />

              <div className="flex space-x-3">
                <button
                  type="submit"
                  disabled={!message.trim()}
                  className="flex-1 py-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 rounded-lg font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Send Action
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Character Card */}
          {selectedCharacter && (
            <div className="bg-gray-800 rounded-lg shadow-xl p-6">
              <h3 className="text-xl font-semibold mb-4">Your Character</h3>

              <div className="space-y-3">
                <div>
                  <h4 className="font-bold text-lg">{selectedCharacter.name}</h4>
                  <p className="text-sm text-gray-400">
                    Level {selectedCharacter.level} {selectedCharacter.race}{' '}
                    {selectedCharacter.class}
                  </p>
                </div>

                <div className="p-3 bg-red-900/20 border border-red-500/30 rounded">
                  <div className="text-xs text-gray-400 mb-1">Hit Points</div>
                  <div className="flex items-center space-x-2">
                    <div className="flex-1 bg-gray-700 rounded-full h-4 overflow-hidden">
                      <div
                        className="bg-gradient-to-r from-red-600 to-red-500 h-full transition-all"
                        style={{
                          width: `${(selectedCharacter.currentHp / selectedCharacter.maxHp) * 100}%`,
                        }}
                      />
                    </div>
                    <span className="font-mono font-bold">
                      {selectedCharacter.currentHp}/{selectedCharacter.maxHp}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {Object.entries(selectedCharacter.stats).map(([key, value]: [string, any]) => (
                    <div key={key} className="p-2 bg-gray-700 rounded text-center">
                      <div className="text-xs text-gray-400 uppercase">{key.slice(0, 3)}</div>
                      <div className="font-bold">{value}</div>
                      <div className="text-xs text-blue-400">
                        {Math.floor((value - 10) / 2) >= 0 ? '+' : ''}
                        {Math.floor((value - 10) / 2)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Dice Roller */}
          <div className="bg-gray-800 rounded-lg shadow-xl p-6">
            <h3 className="text-xl font-semibold mb-4">🎲 Dice Roller</h3>

            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium mb-2">Notation</label>
                <select
                  value={diceNotation}
                  onChange={(e) => setDiceNotation(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="1d4">1d4</option>
                  <option value="1d6">1d6</option>
                  <option value="1d8">1d8</option>
                  <option value="1d10">1d10</option>
                  <option value="1d12">1d12</option>
                  <option value="1d20">1d20</option>
                  <option value="2d6">2d6</option>
                  <option value="3d6">3d6</option>
                  <option value="4d6">4d6</option>
                  <option value="1d20+5">1d20+5</option>
                  <option value="1d20-2">1d20-2</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Purpose (Optional)</label>
                <input
                  type="text"
                  value={dicePurpose}
                  onChange={(e) => setDicePurpose(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="Attack roll, Stealth check, etc."
                />
              </div>

              <button
                onClick={handleRollDice}
                className="w-full py-2 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 rounded-lg font-semibold transition"
              >
                Roll {diceNotation}
              </button>
            </div>
          </div>

          {/* Players & NPCs */}
          <div className="bg-gray-800 rounded-lg shadow-xl p-6">
            <h3 className="text-xl font-semibold mb-4">In This Game</h3>

            <div className="space-y-4">
              <div>
                <h4 className="text-sm font-semibold text-gray-400 mb-2">Players</h4>
                <div className="space-y-2">
                  {currentGame.players.map((player) => (
                    <div
                      key={player.userId}
                      className="flex items-center space-x-2 text-sm"
                    >
                      <div className="w-2 h-2 rounded-full bg-green-500"></div>
                      <span>{player.userId}</span>
                    </div>
                  ))}
                </div>
              </div>

              {currentGame.npcs.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold text-gray-400 mb-2">NPCs</h4>
                  <div className="space-y-2">
                    {currentGame.npcs.map((npc) => (
                      <div
                        key={npc.id}
                        className="flex items-center space-x-2 text-sm"
                      >
                        <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                        <span>{npc.name}</span>
                        {npc.isHostile && <span className="text-red-400">⚔️</span>}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
