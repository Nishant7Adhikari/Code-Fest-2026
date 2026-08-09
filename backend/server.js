const express = require('express');
const cors = require('cors');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config();

// Initialize Database connection & auto-seeding
const db = require('./db');

const casesRouter = require('./routes/cases');
const aiRouter = require('./routes/ai');
const hearingsRouter = require('./routes/hearings');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
app.use('/api/cases', casesRouter);
app.use('/api/cases', aiRouter);
app.use('/api', hearingsRouter);

// Handle Chrome DevTools probe to prevent console 404 noise
app.get('/.well-known/appspecific/com.chrome.devtools.json', (req, res) => {
  res.status(204).end();
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'Nyaya Sathi API', timestamp: new Date() });
});

app.listen(PORT, () => {
  console.log(`Nyaya Sathi Backend running on http://localhost:${PORT}`);
});

