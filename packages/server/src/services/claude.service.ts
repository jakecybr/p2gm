import Anthropic from '@anthropic-ai/sdk';
import { config } from '../config';
import { KeyRotator } from './key-rotator';

interface ClaudeMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface ClaudeResponse {
  content: string;
  usage: {
    inputTokens: number;
    outputTokens: number;
  };
}

export class ClaudeService {
  private keyRotator: KeyRotator;
  private clients: Map<string, Anthropic>;

  constructor() {
    if (config.claude.apiKeys.length === 0) {
      throw new Error('No Claude API keys configured');
    }

    this.keyRotator = new KeyRotator(config.claude.apiKeys);
    this.clients = new Map();

    // Initialize clients for each key
    config.claude.apiKeys.forEach(key => {
      this.clients.set(key, new Anthropic({ apiKey: key }));
    });

    console.log(`✓ Claude service initialized with ${config.claude.apiKeys.length} API keys`);
  }

  /**
   * Complete a conversation using Claude API
   */
  async complete(
    messages: ClaudeMessage[],
    systemPrompt?: string,
    options: {
      temperature?: number;
      maxTokens?: number;
    } = {}
  ): Promise<ClaudeResponse> {
    const apiKey = this.keyRotator.getNext();
    const client = this.clients.get(apiKey)!;

    try {
      const response = await client.messages.create({
        model: config.claude.model,
        max_tokens: options.maxTokens || 4096,
        temperature: options.temperature || 0.7,
        system: systemPrompt,
        messages: messages.map(msg => ({
          role: msg.role,
          content: msg.content,
        })),
      });

      const textContent = response.content.find(block => block.type === 'text');

      return {
        content: textContent?.type === 'text' ? textContent.text : '',
        usage: {
          inputTokens: response.usage.input_tokens,
          outputTokens: response.usage.output_tokens,
        },
      };
    } catch (error: any) {
      console.error('Claude API error:', error.message);

      // If rate limited, try with next key
      if (error.status === 429 && this.keyRotator.getKeyCount() > 1) {
        console.log('Rate limited, trying next API key...');
        return this.complete(messages, systemPrompt, options);
      }

      throw error;
    }
  }

  /**
   * Generate a game master narration
   */
  async generateNarration(
    context: string,
    playerAction: string,
    gameState: any
  ): Promise<string> {
    const systemPrompt = `You are an expert tabletop RPG game master. You create engaging,
descriptive narration that brings the game world to life. You respond to player actions with
vivid descriptions, interesting consequences, and opportunities for further adventure.

Keep responses concise but evocative (2-4 paragraphs maximum). Focus on:
- Sensory details (sights, sounds, smells)
- Emotional impact
- Immediate consequences
- Hints at further opportunities

Current game state: ${JSON.stringify(gameState, null, 2)}`;

    const messages: ClaudeMessage[] = [
      {
        role: 'user',
        content: `Context: ${context}\n\nPlayer action: ${playerAction}\n\nProvide narration for what happens next.`,
      },
    ];

    const response = await this.complete(messages, systemPrompt);
    return response.content;
  }

  /**
   * Make a ruling on a player action
   */
  async makeRuling(
    action: string,
    context: string,
    gameState: any
  ): Promise<{
    allowed: boolean;
    difficulty?: string;
    reasoning: string;
    consequences?: string;
  }> {
    const systemPrompt = `You are a fair and creative tabletop RPG game master making rulings on player actions.

Evaluate the proposed action and provide:
1. Whether it's allowed (yes/no)
2. Difficulty if allowed (easy/moderate/hard/very-hard)
3. Brief reasoning
4. Potential consequences (good or bad)

Respond in JSON format:
{
  "allowed": true/false,
  "difficulty": "easy" | "moderate" | "hard" | "very-hard",
  "reasoning": "explanation",
  "consequences": "what might happen"
}`;

    const messages: ClaudeMessage[] = [
      {
        role: 'user',
        content: `Context: ${context}\n\nGame State: ${JSON.stringify(gameState)}\n\nPlayer wants to: ${action}\n\nProvide your ruling in JSON format.`,
      },
    ];

    const response = await this.complete(messages, systemPrompt, { temperature: 0.3 });

    try {
      return JSON.parse(response.content);
    } catch (e) {
      // Fallback if JSON parsing fails
      return {
        allowed: true,
        difficulty: 'moderate',
        reasoning: response.content,
      };
    }
  }

  /**
   * Get usage statistics
   */
  getStats() {
    return this.keyRotator.getStats();
  }
}

// Singleton instance
let claudeService: ClaudeService | null = null;

export function getClaudeService(): ClaudeService {
  if (!claudeService && config.claude.apiKeys.length > 0) {
    claudeService = new ClaudeService();
  }
  if (!claudeService) {
    throw new Error('Claude service not initialized - no API keys configured');
  }
  return claudeService;
}
