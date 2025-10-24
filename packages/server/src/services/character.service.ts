import { v4 as uuidv4 } from 'uuid';
import { getDatabase } from '../db';
import type { Character, CharacterStats } from '@p2gm/shared';

export class CharacterService {
  private db = getDatabase();

  /**
   * Create a new character
   */
  createCharacter(
    userId: string,
    data: {
      name: string;
      race: string;
      class: string;
      stats: CharacterStats;
      background?: string;
      personality?: string;
      goals?: string;
    }
  ): Character {
    const characterId = uuidv4();
    const now = Math.floor(Date.now() / 1000);

    // Calculate HP based on constitution
    const conModifier = Math.floor((data.stats.constitution - 10) / 2);
    const maxHp = 10 + conModifier; // Simple calculation

    this.db
      .prepare(
        `INSERT INTO characters (id, user_id, name, race, class, level, experience, stats, current_hp, max_hp, background, personality, goals, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, 1, 0, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        characterId,
        userId,
        data.name,
        data.race,
        data.class,
        JSON.stringify(data.stats),
        maxHp,
        maxHp,
        data.background || null,
        data.personality || null,
        data.goals || null,
        now,
        now
      );

    console.log(`✓ Created character: ${data.name} (${characterId})`);

    return this.getCharacter(characterId)!;
  }

  /**
   * Get character by ID
   */
  getCharacter(characterId: string): Character | null {
    const row = this.db
      .prepare('SELECT * FROM characters WHERE id = ?')
      .get(characterId) as any;

    if (!row) return null;

    return {
      id: row.id,
      userId: row.user_id,
      name: row.name,
      race: row.race,
      class: row.class,
      level: row.level,
      experience: row.experience,
      stats: JSON.parse(row.stats),
      currentHp: row.current_hp,
      maxHp: row.max_hp,
      inventory: JSON.parse(row.inventory),
      abilities: JSON.parse(row.abilities),
      background: row.background,
      personality: row.personality,
      goals: row.goals,
      createdAt: new Date(row.created_at * 1000),
      updatedAt: new Date(row.updated_at * 1000),
    };
  }

  /**
   * Get characters for a user
   */
  getUserCharacters(userId: string): Character[] {
    const rows = this.db
      .prepare('SELECT * FROM characters WHERE user_id = ? ORDER BY created_at DESC')
      .all(userId) as any[];

    return rows.map(row => this.getCharacter(row.id)!).filter(Boolean);
  }

  /**
   * Update character
   */
  updateCharacter(characterId: string, updates: Partial<Character>): Character | null {
    const character = this.getCharacter(characterId);
    if (!character) return null;

    const now = Math.floor(Date.now() / 1000);

    const {
      name,
      race,
      class: charClass,
      level,
      experience,
      stats,
      currentHp,
      maxHp,
      inventory,
      abilities,
      background,
      personality,
      goals,
    } = updates;

    this.db
      .prepare(
        `UPDATE characters SET
          name = ?, race = ?, class = ?, level = ?, experience = ?,
          stats = ?, current_hp = ?, max_hp = ?,
          inventory = ?, abilities = ?,
          background = ?, personality = ?, goals = ?,
          updated_at = ?
         WHERE id = ?`
      )
      .run(
        name || character.name,
        race || character.race,
        charClass || character.class,
        level !== undefined ? level : character.level,
        experience !== undefined ? experience : character.experience,
        stats ? JSON.stringify(stats) : JSON.stringify(character.stats),
        currentHp !== undefined ? currentHp : character.currentHp,
        maxHp !== undefined ? maxHp : character.maxHp,
        inventory ? JSON.stringify(inventory) : JSON.stringify(character.inventory),
        abilities ? JSON.stringify(abilities) : JSON.stringify(character.abilities),
        background !== undefined ? background : character.background,
        personality !== undefined ? personality : character.personality,
        goals !== undefined ? goals : character.goals,
        now,
        characterId
      );

    return this.getCharacter(characterId);
  }

  /**
   * Delete character
   */
  deleteCharacter(characterId: string): boolean {
    const result = this.db
      .prepare('DELETE FROM characters WHERE id = ?')
      .run(characterId);

    return result.changes > 0;
  }

  /**
   * Generate random stats
   */
  generateRandomStats(): CharacterStats {
    const rollStat = () => {
      // Roll 4d6, drop lowest
      const rolls = Array.from({ length: 4 }, () => Math.floor(Math.random() * 6) + 1);
      rolls.sort((a, b) => a - b);
      return rolls.slice(1).reduce((a, b) => a + b, 0);
    };

    return {
      strength: rollStat(),
      dexterity: rollStat(),
      constitution: rollStat(),
      intelligence: rollStat(),
      wisdom: rollStat(),
      charisma: rollStat(),
    };
  }
}

// Singleton instance
let characterService: CharacterService | null = null;

export function getCharacterService(): CharacterService {
  if (!characterService) {
    characterService = new CharacterService();
  }
  return characterService;
}
