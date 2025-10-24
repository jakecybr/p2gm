import { Router } from 'express';
import { getCharacterService } from '../services/character.service';

const router = Router();
const characterService = getCharacterService();

// Get all characters for a user
router.get('/', (req, res) => {
  try {
    const { userId } = req.query;

    if (!userId) {
      return res.status(400).json({ error: 'userId query parameter is required' });
    }

    const characters = characterService.getUserCharacters(userId as string);
    res.json(characters);
  } catch (error: any) {
    console.error('Error getting characters:', error);
    res.status(500).json({ error: error.message });
  }
});

// Create a new character
router.post('/', (req, res) => {
  try {
    const { userId, name, race, class: charClass, stats, background, personality, goals } = req.body;

    if (!userId || !name || !race || !charClass || !stats) {
      return res.status(400).json({
        error: 'userId, name, race, class, and stats are required',
      });
    }

    const character = characterService.createCharacter(userId, {
      name,
      race,
      class: charClass,
      stats,
      background,
      personality,
      goals,
    });

    res.status(201).json(character);
  } catch (error: any) {
    console.error('Error creating character:', error);
    res.status(500).json({ error: error.message });
  }
});

// Generate random stats
router.get('/generate-stats', (req, res) => {
  try {
    const stats = characterService.generateRandomStats();
    res.json(stats);
  } catch (error: any) {
    console.error('Error generating stats:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get a specific character
router.get('/:id', (req, res) => {
  try {
    const character = characterService.getCharacter(req.params.id);

    if (!character) {
      return res.status(404).json({ error: 'Character not found' });
    }

    res.json(character);
  } catch (error: any) {
    console.error('Error getting character:', error);
    res.status(500).json({ error: error.message });
  }
});

// Update a character
router.put('/:id', (req, res) => {
  try {
    const updates = req.body;
    const character = characterService.updateCharacter(req.params.id, updates);

    if (!character) {
      return res.status(404).json({ error: 'Character not found' });
    }

    res.json(character);
  } catch (error: any) {
    console.error('Error updating character:', error);
    res.status(500).json({ error: error.message });
  }
});

// Delete a character
router.delete('/:id', (req, res) => {
  try {
    const success = characterService.deleteCharacter(req.params.id);

    if (!success) {
      return res.status(404).json({ error: 'Character not found' });
    }

    res.status(204).send();
  } catch (error: any) {
    console.error('Error deleting character:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
