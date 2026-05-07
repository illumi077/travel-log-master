const { Router } = require('express');
const { rateLimit } = require('express-rate-limit');
const MongoStore = require('rate-limit-mongo');

const LogEntry = require('../models/LogEntry');

const {
  DATABASE_URL,
} = process.env;

const router = Router();

const rateLimitDelay = 10 * 1000; // 10 second delay
const limiter = rateLimit({
  store: new MongoStore({
    uri: DATABASE_URL || 'mongodb://localhost/travel-log',
    expireTimeMs: rateLimitDelay,
  }),
  max: 10, // Increased limit for authenticated users
  windowMs: rateLimitDelay,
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
    if (!userId) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const logEntry = new LogEntry({
      ...req.body,
      user_id: userId,
    });
    
    const createdEntry = await logEntry.save();
    res.json(createdEntry);
  } catch (error) {
    if (error.name === 'ValidationError') {
      res.status(422);
    }
    next(error);
  }
});

module.exports = router;
