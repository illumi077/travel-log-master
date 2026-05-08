const { Router } = require('express');
const { rateLimit } = require('express-rate-limit');

const LogEntry = require('../models/LogEntry');

const {
  DATABASE_URL,
} = process.env;

const router = Router();

const rateLimitDelay = 10 * 1000; // 10 second delay
const limiter = rateLimit({
  windowMs: rateLimitDelay,
  max: 10, // Increased limit for authenticated users
  standardHeaders: true,
  legacyHeaders: false,
});

router.get('/', async (req, res, next) => {
  try {
    const userId = req.auth?.userId;
    if (!userId) {
      return res.status(401).json({ message: 'Unauthorized' });
    }
    const entries = await LogEntry.find({ user_id: userId });
    res.json(entries);
  } catch (error) {
    next(error);
  }
});

router.post('/', limiter, async (req, res, next) => {
  try {
    const userId = req.auth?.userId;
    console.log('POST /api/logs request from userId:', userId);
    
    if (!userId) {
      console.warn('Unauthorized attempt to create log entry');
      return res.status(401).json({ message: 'Unauthorized' });
    }

    console.log('Saving log entry for body:', req.body);
    const logEntry = new LogEntry({
      ...req.body,
      user_id: userId,
    });
    
    const createdEntry = await logEntry.save();
    console.log('Log entry created successfully:', createdEntry._id);
    res.json(createdEntry);
  } catch (error) {
    console.error('Error creating log entry:', error);
    if (error.name === 'ValidationError') {
      res.status(422);
    }
    next(error);
  }
});

module.exports = router;
