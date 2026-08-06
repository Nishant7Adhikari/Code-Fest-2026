const express = require('express');
const cors = require('cors');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'Nyaya Sathi API', timestamp: new Date() });
});

// Routes will be registered here by team members:
// const casesRouter = require('./routes/cases');
// const hearingsRouter = require('./routes/hearings');
// const aiRouter = require('./routes/ai');
// app.use('/api/cases', casesRouter);
// app.use('/api/hearings', hearingsRouter);
// app.use('/api', aiRouter);

app.listen(PORT, () => {
  console.log(`Nyaya Sathi Backend running on http://localhost:${PORT}`);
});
