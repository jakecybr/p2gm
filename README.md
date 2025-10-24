# P2GM - AI-Powered Multiplayer TTRPG Platform

A forum-style multiplayer tabletop RPG platform powered by AI agents. Play concurrent D&D-style games with intelligent NPCs, dynamic storytelling, and persistent memory.

## Features

- 🎲 **Multiple Concurrent Games**: Forum-style browser for ongoing games
- 🤖 **AI Game Master**: Claude manages story, memory, and game state
- 👥 **Intelligent NPCs**: Player2-powered NPCs with unique personalities
- ⚔️ **AI Enemies**: Dynamic combat with intelligent opponents
- 📚 **Persistent Memory**: Long-term story and character tracking
- 🎭 **Character Management**: Create and manage multiple characters
- 🔄 **Real-time Updates**: WebSocket-powered live gameplay
- 🎨 **Simple TTRPG Rules**: Flexible, narrative-focused mechanics

## Tech Stack

**Frontend**: React + TypeScript + Vite + TailwindCSS
**Backend**: Node.js + Express + TypeScript + Socket.io
**Database**: SQLite (simple, portable)
**AI**: Player2 App + Claude API + OpenAI API

## Prerequisites

- **Node.js** 18+
- **Player2 App** running locally (provides `http://localhost:4315/v1`)
- **Claude API Keys** (from Anthropic)
- **OpenAI API Keys** (optional, as backup)

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment

```bash
cp .env.example .env
```

Edit `.env` and add your API keys:

```env
# Add multiple Claude keys for load balancing
CLAUDE_API_KEYS=sk-ant-key1,sk-ant-key2,sk-ant-key3

# Add OpenAI keys (optional)
OPENAI_API_KEYS=sk-key1,sk-key2

# Player2 App should be running on localhost:4315
PLAYER2_BASE_URL=http://localhost:4315/v1
```

### 3. Start Player2 App

Make sure the Player2 App is running on your machine. The API should be accessible at `http://localhost:4315/v1`.

### 4. Run the Application

```bash
# Development mode (runs both frontend and backend)
npm run dev

# Production build
npm run build
npm start
```

The app will be available at:
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:3000

## Project Structure

```
p2gm/
├── packages/
│   ├── server/          # Backend API server
│   │   ├── src/
│   │   │   ├── api/     # API routes
│   │   │   ├── services/
│   │   │   │   ├── player2.service.ts    # Player2 API integration
│   │   │   │   ├── claude.service.ts     # Claude API with key rotation
│   │   │   │   ├── openai.service.ts     # OpenAI API integration
│   │   │   │   ├── game.service.ts       # Game logic
│   │   │   │   └── ai-orchestrator.ts    # AI coordination
│   │   │   ├── db/      # Database models
│   │   │   └── index.ts
│   │   └── package.json
│   │
│   ├── client/          # React frontend
│   │   ├── src/
│   │   │   ├── components/
│   │   │   │   ├── GameBrowser.tsx       # Forum-style game list
│   │   │   │   ├── GameSession.tsx       # Active game interface
│   │   │   │   ├── CharacterSheet.tsx    # Character management
│   │   │   │   └── ChatInterface.tsx     # Game chat
│   │   │   ├── hooks/
│   │   │   ├── services/
│   │   │   └── App.tsx
│   │   └── package.json
│   │
│   └── shared/          # Shared types
│       └── types.ts
│
├── data/                # SQLite database (created on first run)
├── .env                 # Configuration (create from .env.example)
└── package.json
```

## How It Works

### AI Architecture

1. **Game Master (Claude API)**
   - Manages story progression
   - Handles game state updates
   - Generates narrative descriptions
   - Makes rulings on player actions
   - Multiple API keys rotate for rate limiting

2. **NPCs (Player2 API)**
   - Each NPC is a spawned Player2 agent
   - Maintains conversation history
   - Has unique personality and voice settings
   - Can execute game commands

3. **Enemies (Hybrid)**
   - Strategic decisions via Claude/OpenAI
   - Combat actions via game engine
   - Intelligent behavior patterns

### Game Flow

1. Player creates/joins a game from forum browser
2. Game Master AI sets the scene
3. Players take actions (chat, roll dice, use abilities)
4. AI processes actions and updates game state
5. NPCs respond intelligently via Player2 agents
6. Game state persists in database
7. Memory system tracks long-term story elements

### API Key Rotation

The system automatically rotates between multiple API keys to:
- Avoid rate limits
- Increase throughput
- Provide redundancy
- Balance load across accounts

## Usage

### Creating a Game

1. Click "New Game" in the game browser
2. Set game title, description, and settings
3. AI Game Master generates opening scene
4. Invite friends via game link

### Playing

- **Chat**: Type messages to interact with the world
- **Dice Rolls**: Use `/roll 1d20` or click dice buttons
- **Actions**: Describe what your character does
- **NPCs**: Talk to NPCs who respond intelligently
- **Combat**: Initiative-based turn system with AI enemies

### Character Management

- Create multiple characters per user
- Track stats, inventory, and abilities
- Character progression and leveling
- Relationship tracking with NPCs

## API Endpoints

### Games
- `GET /api/games` - List all games
- `POST /api/games` - Create new game
- `GET /api/games/:id` - Get game details
- `PUT /api/games/:id` - Update game
- `DELETE /api/games/:id` - Delete game

### Characters
- `GET /api/characters` - List characters
- `POST /api/characters` - Create character
- `GET /api/characters/:id` - Get character
- `PUT /api/characters/:id` - Update character

### Gameplay
- `POST /api/games/:id/action` - Submit player action
- `POST /api/games/:id/roll` - Roll dice
- `GET /api/games/:id/history` - Get chat history

### WebSocket Events
- `game:join` - Join a game session
- `game:action` - Player action
- `game:update` - Game state update
- `chat:message` - New chat message
- `npc:spawn` - NPC spawned
- `npc:response` - NPC response

## Configuration

### Player2 API

The Player2 App must be running locally. No API keys needed - it uses the local app's authentication.

### Multiple AI Providers

The system supports multiple AI providers with automatic failover:

1. **Claude** (Primary) - Best for narrative and complex decisions
2. **OpenAI** (Fallback) - Backup if Claude rate limited

### Database

SQLite database stores:
- Game sessions and state
- Characters and inventories
- Chat history
- Memory and relationships
- NPC configurations

## Development

```bash
# Install dependencies
npm install

# Run in development mode
npm run dev

# Build for production
npm run build

# Run tests (TODO)
npm test
```

## Contributing

This is a private project for friends. Feel free to fork and adapt for your own group!

## License

MIT

## Credits

- **Player2 API** for intelligent NPC agents
- **Anthropic Claude** for game master AI
- **OpenAI** for additional AI capabilities
