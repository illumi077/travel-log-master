const express = require('express');
const morgan = require('morgan');
const helmet = require('helmet');
const cors = require('cors');
const mongoose = require('mongoose');
const { ClerkExpressWithAuth } = require('@clerk/clerk-sdk-node');

require('dotenv').config();

const middlewares = require('./middlewares');
const logs = require('./api/logs');

const app = express();

if (process.env.NODE_ENV === 'production') {
  app.enable('trust proxy');
}

mongoose.connect(process.env.DATABASE_URL);

app.use(morgan('common'));
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        'default-src': ["'self'"],
        'script-src': ["'self'", "'unsafe-inline'"],
        'style-src': ["'self'", "'unsafe-inline'", 'https:'],
        'img-src': ["'self'", 'data:', 'https:', 'res.cloudinary.com'],
        'connect-src': ["'self'", 'https://demotiles.maplibre.org', 'https://tiles.basemaps.cartocdn.com'],
      },
    },
  })
);
app.use(cors({
  origin: process.env.CORS_ORIGIN,
}));
app.use(express.json());
app.use(ClerkExpressWithAuth());

app.get('/', (req, res) => {
  res.json({
    message: 'Hello World!',
  });
});

app.use('/api/logs', logs);

app.use(middlewares.notFound);
app.use(middlewares.errorHandler);

const port = process.env.PORT || 1337;
if (process.env.NODE_ENV !== 'production') {
  app.listen(port, () => {
    console.log(`Listening at http://localhost:${port}`);
  });
}

module.exports = app;
