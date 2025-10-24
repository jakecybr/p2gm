import dotenv from 'dotenv';
import path from 'path';

// Load environment variables
dotenv.config({ path: path.join(__dirname, '../../../.env') });

export const config = {
  port: parseInt(process.env.PORT || '3000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',

  // Player2 API (local app)
  player2: {
    baseUrl: process.env.PLAYER2_BASE_URL || 'http://localhost:4315/v1',
  },

  // Claude API Keys (comma-separated)
  claude: {
    apiKeys: (process.env.CLAUDE_API_KEYS || '').split(',').filter(Boolean),
    model: process.env.CLAUDE_MODEL || 'claude-3-5-sonnet-20241022',
  },

  // OpenAI API Keys (comma-separated)
  openai: {
    apiKeys: (process.env.OPENAI_API_KEYS || '').split(',').filter(Boolean),
    model: process.env.OPENAI_MODEL || 'gpt-4-turbo-preview',
  },

  // Database
  database: {
    path: process.env.DATABASE_PATH || path.join(__dirname, '../../../data/game.db'),
  },

  // Session
  session: {
    secret: process.env.SESSION_SECRET || 'p2gm-secret-change-in-production',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  },

  // CORS
  cors: {
    allowedOrigins: (process.env.ALLOWED_ORIGINS || 'http://localhost:5173')
      .split(',')
      .map(s => s.trim()),
  },
};

// Validate configuration
export function validateConfig() {
  const errors: string[] = [];

  if (config.claude.apiKeys.length === 0 && config.openai.apiKeys.length === 0) {
    errors.push('No AI API keys configured. Add CLAUDE_API_KEYS or OPENAI_API_KEYS to .env');
  }

  if (errors.length > 0) {
    console.error('Configuration errors:');
    errors.forEach(err => console.error(`  - ${err}`));
    console.error('\nPlease check your .env file and try again.');
    process.exit(1);
  }

  console.log('✓ Configuration validated');
  console.log(`  - Claude API keys: ${config.claude.apiKeys.length}`);
  console.log(`  - OpenAI API keys: ${config.openai.apiKeys.length}`);
  console.log(`  - Player2 URL: ${config.player2.baseUrl}`);
}
