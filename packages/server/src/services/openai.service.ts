import OpenAI from 'openai';
import { config } from '../config';
import { KeyRotator } from './key-rotator';

interface OpenAIMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface OpenAIResponse {
  content: string;
  usage: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

export class OpenAIService {
  private keyRotator: KeyRotator;
  private clients: Map<string, OpenAI>;

  constructor() {
    if (config.openai.apiKeys.length === 0) {
      throw new Error('No OpenAI API keys configured');
    }

    this.keyRotator = new KeyRotator(config.openai.apiKeys);
    this.clients = new Map();

    // Initialize clients for each key
    config.openai.apiKeys.forEach(key => {
      this.clients.set(key, new OpenAI({ apiKey: key }));
    });

    console.log(`✓ OpenAI service initialized with ${config.openai.apiKeys.length} API keys`);
  }

  /**
   * Complete a conversation using OpenAI API
   */
  async complete(
    messages: OpenAIMessage[],
    options: {
      temperature?: number;
      maxTokens?: number;
    } = {}
  ): Promise<OpenAIResponse> {
    const apiKey = this.keyRotator.getNext();
    const client = this.clients.get(apiKey)!;

    try {
      const response = await client.chat.completions.create({
        model: config.openai.model,
        messages: messages,
        temperature: options.temperature || 0.7,
        max_tokens: options.maxTokens,
      });

      const choice = response.choices[0];

      return {
        content: choice.message.content || '',
        usage: {
          promptTokens: response.usage?.prompt_tokens || 0,
          completionTokens: response.usage?.completion_tokens || 0,
          totalTokens: response.usage?.total_tokens || 0,
        },
      };
    } catch (error: any) {
      console.error('OpenAI API error:', error.message);

      // If rate limited, try with next key
      if (error.status === 429 && this.keyRotator.getKeyCount() > 1) {
        console.log('Rate limited, trying next API key...');
        return this.complete(messages, options);
      }

      throw error;
    }
  }

  /**
   * Generate combat tactics for an enemy
   */
  async generateCombatTactics(
    enemyName: string,
    enemyDescription: string,
    combatSituation: string
  ): Promise<string> {
    const messages: OpenAIMessage[] = [
      {
        role: 'system',
        content: `You are a tactical combat AI for a tabletop RPG. Generate intelligent combat decisions for NPCs/enemies based on their nature and the situation. Be creative but realistic.`,
      },
      {
        role: 'user',
        content: `Enemy: ${enemyName}\nDescription: ${enemyDescription}\n\nCombat Situation: ${combatSituation}\n\nWhat does ${enemyName} do? (One action, be specific and tactical)`,
      },
    ];

    const response = await this.complete(messages, { temperature: 0.8 });
    return response.content;
  }

  /**
   * Get usage statistics
   */
  getStats() {
    return this.keyRotator.getStats();
  }
}

// Singleton instance
let openaiService: OpenAIService | null = null;

export function getOpenAIService(): OpenAIService | null {
  if (!openaiService && config.openai.apiKeys.length > 0) {
    openaiService = new OpenAIService();
  }
  return openaiService;
}
