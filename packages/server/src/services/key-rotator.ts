/**
 * API Key Rotator
 * Rotates through multiple API keys to avoid rate limits
 */
export class KeyRotator {
  private keys: string[];
  private currentIndex: number = 0;
  private keyUsage: Map<string, { count: number; lastUsed: number }>;

  constructor(keys: string[]) {
    if (keys.length === 0) {
      throw new Error('KeyRotator requires at least one API key');
    }

    this.keys = keys;
    this.keyUsage = new Map();

    // Initialize usage tracking
    keys.forEach(key => {
      this.keyUsage.set(key, { count: 0, lastUsed: 0 });
    });
  }

  /**
   * Get the next available API key
   */
  getNext(): string {
    const key = this.keys[this.currentIndex];
    const usage = this.keyUsage.get(key)!;

    // Update usage
    usage.count++;
    usage.lastUsed = Date.now();

    // Rotate to next key
    this.currentIndex = (this.currentIndex + 1) % this.keys.length;

    return key;
  }

  /**
   * Get a specific key by index
   */
  getByIndex(index: number): string {
    if (index < 0 || index >= this.keys.length) {
      throw new Error(`Invalid key index: ${index}`);
    }
    return this.keys[index];
  }

  /**
   * Get usage statistics
   */
  getStats() {
    const stats: Record<string, { count: number; lastUsed: Date | null }> = {};

    this.keys.forEach((key, index) => {
      const usage = this.keyUsage.get(key)!;
      const maskedKey = `${key.substring(0, 8)}...${key.substring(key.length - 4)}`;

      stats[`key_${index}`] = {
        count: usage.count,
        lastUsed: usage.lastUsed ? new Date(usage.lastUsed) : null,
      };
    });

    return stats;
  }

  /**
   * Get total number of keys
   */
  getKeyCount(): number {
    return this.keys.length;
  }
}
