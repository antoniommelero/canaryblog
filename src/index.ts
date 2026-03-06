import express from 'express';
import { logger } from './utils/logger.js';
import { db } from './db/inMemoryStore.js';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

app.get('/', (req, res) => {
  logger.info('Root endpoint accessed');
  res.json({ message: 'API v1.5.0 Running', status: 'ok' });
});

app.get('/health', (req, res) => {
  res.json({ status: 'healthy' });
});

app.post('/data', (req, res) => {
  const { key, value } = req.body;
  db.set(key, value);
  logger.debug('Data stored', { key });
  res.json({ success: true });
});

app.listen(PORT, () => {
  logger.info(`Server running on http://localhost:${PORT}`);
});
