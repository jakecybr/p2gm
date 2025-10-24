import { Router } from 'express';
import { getUserService } from '../services/user.service';

const router = Router();
const userService = getUserService();

// Get all users
router.get('/', (req, res) => {
  try {
    const users = userService.getAllUsers();
    res.json(users);
  } catch (error: any) {
    console.error('Error getting users:', error);
    res.status(500).json({ error: error.message });
  }
});

// Create a new user
router.post('/', (req, res) => {
  try {
    const { username, displayName, avatar } = req.body;

    if (!username || !displayName) {
      return res.status(400).json({ error: 'username and displayName are required' });
    }

    // Check if username already exists
    const existing = userService.getUserByUsername(username);
    if (existing) {
      return res.status(409).json({ error: 'Username already exists' });
    }

    const user = userService.createUser(username, displayName, avatar);
    res.status(201).json(user);
  } catch (error: any) {
    console.error('Error creating user:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get a specific user
router.get('/:id', (req, res) => {
  try {
    const user = userService.getUser(req.params.id);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(user);
  } catch (error: any) {
    console.error('Error getting user:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get user by username
router.get('/by-username/:username', (req, res) => {
  try {
    const user = userService.getUserByUsername(req.params.username);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(user);
  } catch (error: any) {
    console.error('Error getting user:', error);
    res.status(500).json({ error: error.message });
  }
});

// Update a user
router.put('/:id', (req, res) => {
  try {
    const updates = req.body;
    const user = userService.updateUser(req.params.id, updates);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(user);
  } catch (error: any) {
    console.error('Error updating user:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
