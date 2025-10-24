# Getting Started with P2GM

Welcome to P2GM - your AI-powered multiplayer TTRPG platform! This guide will help you set up and run the application.

## Prerequisites

Before you begin, make sure you have:

- ✅ **Node.js 18+** installed
- ✅ **Player2 App** running locally (provides `http://localhost:4315/v1`)
- ✅ **Claude API Keys** from Anthropic (https://console.anthropic.com/)
- ✅ **OpenAI API Keys** (optional, as fallback)

## Installation

### Step 1: Install Dependencies

```bash
# From the root directory
npm install
```

This will install all dependencies for the entire monorepo (backend, frontend, and shared packages).

### Step 2: Configure Environment

```bash
# Copy the example environment file
cp .env.example .env
```

Now edit the `.env` file and add your API keys:

```env
# Server Configuration
PORT=3000
NODE_ENV=development

# Player2 App (local - should work if app is running)
PLAYER2_BASE_URL=http://localhost:4315/v1

# Claude API Keys (ADD YOUR KEYS HERE)
# Separate multiple keys with commas for load balancing
CLAUDE_API_KEYS=sk-ant-api03-YOUR_KEY_1,sk-ant-api03-YOUR_KEY_2

# OpenAI API Keys (OPTIONAL - fallback)
OPENAI_API_KEYS=sk-YOUR_OPENAI_KEY_1,sk-YOUR_OPENAI_KEY_2

# Database (default is fine)
DATABASE_PATH=./data/game.db

# Session Secret (change in production)
SESSION_SECRET=change-this-secret-key

# CORS (default is fine for local development)
ALLOWED_ORIGINS=http://localhost:5173
```

### Step 3: Start Player2 App

Make sure the Player2 App is running on your machine. You should be able to access:
- http://localhost:4315/v1/health

If this doesn't work, start the Player2 App first!

### Step 4: Run the Application

```bash
# Development mode (runs both frontend and backend)
npm run dev
```

This will start:
- **Backend Server** on http://localhost:3000
- **Frontend App** on http://localhost:5173

Open http://localhost:5173 in your browser to start playing!

## First Time Setup

### 1. Create a User

When you first open the app, you'll see a user selection screen. Click **"Create New User"** and enter:
- Username (unique identifier, lowercase)
- Display Name (your friendly name)

### 2. Create a Character

Before joining a game, you'll need a character:
- Click **"New Character"**
- Enter character name, race, and class
- Click **"Generate Stats"** to roll random stats
- Click **"Create Character"**

### 3. Create or Join a Game

**To Create a New Game:**
- Click **"New Game"** in the Game Browser
- Enter a title and description
- Click **"Create Game"**
- The AI Game Master will generate an opening scene!

**To Join an Existing Game:**
- Click on any game in the Game Browser
- Select your character
- Click **"Select"** to join!

## How to Play

### Chat and Actions

In the game session, you can:

1. **Describe Actions**: Type what your character does in the text box
   - "I search the room for hidden doors"
   - "I try to persuade the guard to let us pass"
   - "I attack the goblin with my sword"

2. **Roll Dice**: Use the dice roller in the sidebar
   - Select notation (1d20, 2d6, etc.)
   - Add a purpose (optional)
   - Click "Roll"

3. **Talk to NPCs**: NPCs are powered by Player2 AI
   - They'll respond intelligently to your actions
   - They can remember previous interactions
   - They can execute game commands

### Game Master AI

The Claude-powered Game Master will:
- Generate narrative descriptions
- Make rulings on your actions
- Update the game world
- Create engaging story moments
- Handle multiple players simultaneously

### Real-Time Multiplayer

- All players see updates in real-time via WebSockets
- Multiple friends can join the same game
- Each player controls their own character
- The AI manages NPCs and enemies

## Tips for Best Experience

1. **Be Descriptive**: The AI responds best to detailed actions
   - ❌ "I look around"
   - ✅ "I carefully examine the ancient stone walls, looking for any cracks or unusual patterns that might indicate a hidden passage"

2. **Use Multiple AI Keys**: Add 2-3 Claude API keys to avoid rate limits
   - The system automatically rotates between keys
   - This allows faster, more responsive gameplay

3. **Player2 for NPCs**: The Player2 app handles all NPC conversations
   - Make sure it's running before spawning NPCs
   - NPCs maintain conversation history
   - They can interact with the game world

4. **Roll Dice for Important Actions**:
   - Combat: 1d20 for attacks and saves
   - Skill Checks: 1d20 + modifiers
   - Damage: Weapon dice (1d8, 2d6, etc.)

## Troubleshooting

### "Failed to fetch users/games"
- Make sure the backend server is running on port 3000
- Check the terminal for error messages

### "Failed to spawn NPC"
- Verify Player2 App is running: http://localhost:4315/v1/health
- Check that you're logged into the Player2 App

### "Claude API error / Rate limited"
- Add more Claude API keys to `.env`
- The system will automatically rotate between them
- Make sure your keys are valid and have credit

### "WebSocket disconnected"
- This is normal - it will reconnect automatically
- If it doesn't, refresh the page

### Database is locked
- Close the application
- Delete `data/game.db`
- Restart - it will create a fresh database

## Architecture Overview

```
Frontend (React + Vite)
    ↓ HTTP + WebSocket
Backend (Express + Socket.io)
    ↓
┌─────────────┬──────────────┬────────────────┐
│   Player2   │    Claude    │     OpenAI     │
│  (NPCs)     │  (Game AI)   │   (Fallback)   │
└─────────────┴──────────────┴────────────────┘
    ↓
SQLite Database
```

### Key Technologies

- **Backend**: Node.js, Express, Socket.io, TypeScript
- **Frontend**: React, Vite, TailwindCSS, Zustand
- **Database**: SQLite (simple, portable)
- **AI**: Player2 API, Claude API, OpenAI API

## Advanced Configuration

### Custom Game Rules

Edit `packages/server/src/services/game.service.ts` to customize:
- Dice mechanics
- Character stats
- Level progression
- Combat rules

### Custom NPC Behavior

Edit NPC system prompts when spawning them to create unique personalities and behaviors.

### Custom UI

The frontend uses TailwindCSS - easily customize colors, layout, and styling in the component files.

## What's Next?

Explore these features:
- Create complex multi-session campaigns
- Build rich NPC personalities
- Design custom encounters
- Track long-term character progression
- Experiment with different game systems

## Support

For issues or questions:
- Check the main README.md
- Review error messages in the browser console
- Check server logs in the terminal

## Have Fun!

You're all set! Gather your friends, create epic characters, and embark on AI-powered adventures. The only limit is your imagination! 🎲✨
