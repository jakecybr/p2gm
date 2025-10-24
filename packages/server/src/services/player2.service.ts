import { config } from '../config';

interface Player2NPCConfig {
  name: string;
  short_name: string;
  character_description: string;
  system_prompt: string;
  commands?: Array<{
    name: string;
    description: string;
    parameters: any;
    never_respond_with_message?: boolean;
  }>;
}

interface Player2ChatMessage {
  sender_name: string;
  sender_message: string;
  game_state_info?: string;
}

interface Player2NPCResponse {
  npc_id: string;
  message: string;
  command?: Array<{
    name: string;
    arguments: Record<string, any>;
  }>;
  error?: string;
}

export class Player2Service {
  private baseUrl: string;
  private activeNPCs: Map<string, string>; // npcId -> player2Id

  constructor() {
    this.baseUrl = config.player2.baseUrl;
    this.activeNPCs = new Map();
    console.log(`✓ Player2 service initialized (${this.baseUrl})`);
  }

  /**
   * Check if Player2 app is running
   */
  async checkHealth(): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/health`, {
        method: 'GET',
      });
      return response.ok;
    } catch (error) {
      console.error('Player2 health check failed:', error);
      return false;
    }
  }

  /**
   * Spawn a new NPC
   */
  async spawnNPC(npcConfig: Player2NPCConfig): Promise<string> {
    try {
      const response = await fetch(`${this.baseUrl}/npcs/spawn`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: npcConfig.name,
          short_name: npcConfig.short_name,
          character_description: npcConfig.character_description,
          system_prompt: npcConfig.system_prompt,
          commands: npcConfig.commands || [],
          keep_game_state: true,
          tts: null, // No TTS needed
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to spawn NPC: ${response.statusText}`);
      }

      const player2Id = await response.json();
      console.log(`✓ Spawned NPC: ${npcConfig.name} (${player2Id})`);

      return player2Id;
    } catch (error: any) {
      console.error('Error spawning NPC:', error.message);
      throw error;
    }
  }

  /**
   * Send a message to an NPC
   */
  async sendMessage(
    player2Id: string,
    message: Player2ChatMessage
  ): Promise<void> {
    try {
      const response = await fetch(`${this.baseUrl}/npcs/${player2Id}/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(message),
      });

      if (!response.ok) {
        throw new Error(`Failed to send message to NPC: ${response.statusText}`);
      }

      console.log(`✓ Sent message to NPC ${player2Id}`);
    } catch (error: any) {
      console.error('Error sending message to NPC:', error.message);
      throw error;
    }
  }

  /**
   * Listen for NPC responses
   * Returns an async iterator that yields responses as they arrive
   */
  async *streamResponses(): AsyncGenerator<Player2NPCResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/npcs/responses`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to connect to NPC response stream: ${response.statusText}`);
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('No response body reader available');
      }

      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();

        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        // Split by newlines (newline-delimited JSON)
        const lines = buffer.split('\n');
        buffer = lines.pop() || ''; // Keep incomplete line in buffer

        for (const line of lines) {
          if (line.trim()) {
            try {
              const data = JSON.parse(line);
              yield data as Player2NPCResponse;
            } catch (e) {
              console.error('Failed to parse NPC response:', line);
            }
          }
        }
      }
    } catch (error: any) {
      console.error('Error streaming NPC responses:', error.message);
      throw error;
    }
  }

  /**
   * Kill an NPC
   */
  async killNPC(player2Id: string): Promise<void> {
    try {
      const response = await fetch(`${this.baseUrl}/npcs/${player2Id}/kill`, {
        method: 'POST',
      });

      if (!response.ok) {
        throw new Error(`Failed to kill NPC: ${response.statusText}`);
      }

      console.log(`✓ Killed NPC ${player2Id}`);
      this.activeNPCs.delete(player2Id);
    } catch (error: any) {
      console.error('Error killing NPC:', error.message);
      throw error;
    }
  }

  /**
   * Get NPC conversation history
   */
  async getNPCHistory(player2Id: string): Promise<any[]> {
    try {
      const response = await fetch(`${this.baseUrl}/npcs/${player2Id}/history`, {
        method: 'GET',
      });

      if (!response.ok) {
        throw new Error(`Failed to get NPC history: ${response.statusText}`);
      }

      const data = await response.json();
      return data.history || [];
    } catch (error: any) {
      console.error('Error getting NPC history:', error.message);
      throw error;
    }
  }

  /**
   * Register an active NPC
   */
  registerNPC(npcId: string, player2Id: string) {
    this.activeNPCs.set(npcId, player2Id);
  }

  /**
   * Get Player2 ID for an NPC
   */
  getPlayer2Id(npcId: string): string | undefined {
    return this.activeNPCs.get(npcId);
  }
}

// Singleton instance
let player2Service: Player2Service | null = null;

export function getPlayer2Service(): Player2Service {
  if (!player2Service) {
    player2Service = new Player2Service();
  }
  return player2Service;
}
