require('dotenv').config();
const express = require('express');
const connectDB = require('./config/db');
const fileRoutes = require('./src/routes/fileRoutes');
const logger = require('./src/utils/logger');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

connectDB();

app.use('/api/files', fileRoutes);

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'secure-file-proxy', version: '1.0.0' });
});

app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Global error handler — must have 4 params for Express to treat it as error middleware
app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
  logger.error(`Unhandled error: ${err.message}`);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  logger.info(`Secure File Proxy running on port ${PORT}`);
});

module.exports = app;
