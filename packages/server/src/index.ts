import express from 'express';
import cors from 'cors';
import session from 'express-session';
import { createServer } from 'http';
import { config, validateConfig } from './config';
import { getDatabase } from './db';
import { initializeWebSocket } from './websocket';

// Import routes
import usersRouter from './api/users';
import charactersRouter from './api/characters';
import gamesRouter from './api/games';

// Validate configuration
validateConfig();

// Initialize database
getDatabase();

// Create Express app
const app = express();
const httpServer = createServer(app);

// Middleware
app.use(cors({
  origin: config.cors.allowedOrigins,
  credentials: true,
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(
  session({
    secret: config.session.secret,
    resave: false,
    saveUninitialized: false,
    cookie: {
      maxAge: config.session.maxAge,
      httpOnly: true,
      secure: config.nodeEnv === 'production',
    },
  })
);

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    environment: config.nodeEnv,
  });
});

// API routes
app.use('/api/users', usersRouter);
app.use('/api/characters', charactersRouter);
app.use('/api/games', gamesRouter);

// Error handling middleware
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    error: 'Internal server error',
    message: config.nodeEnv === 'development' ? err.message : undefined,
  });
});

// Initialize WebSocket
const io = initializeWebSocket(httpServer);

// Start server
httpServer.listen(config.port, () => {
  console.log('');
  console.log('═══════════════════════════════════════════════════════════');
  console.log('   🎲 P2GM - AI-Powered Multiplayer TTRPG Platform');
  console.log('═══════════════════════════════════════════════════════════');
  console.log(`   Server:      http://localhost:${config.port}`);
  console.log(`   WebSocket:   ws://localhost:${config.port}`);
  console.log(`   Environment: ${config.nodeEnv}`);
  console.log(`   Player2:     ${config.player2.baseUrl}`);
  console.log('───────────────────────────────────────────────────────────');
  console.log('   API Endpoints:');
  console.log(`   - GET    /health`);
  console.log(`   - GET    /api/users`);
  console.log(`   - POST   /api/users`);
  console.log(`   - GET    /api/characters`);
  console.log(`   - POST   /api/characters`);
  console.log(`   - GET    /api/games`);
  console.log(`   - POST   /api/games`);
  console.log(`   - POST   /api/games/:id/action`);
  console.log(`   - POST   /api/games/:id/roll`);
  console.log('───────────────────────────────────────────────────────────');
  console.log('   WebSocket Events:');
  console.log('   - game:join');
  console.log('   - game:action');
  console.log('   - chat:send');
  console.log('   - dice:roll');
  console.log('═══════════════════════════════════════════════════════════');
  console.log('');
  console.log('✓ Server ready! Waiting for connections...');
  console.log('');
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully...');
  httpServer.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});
