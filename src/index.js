const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const dotenv = require('dotenv');
const apiRoutes = require('./routes/api');
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./config/swagger');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4029;

// Middleware
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());

// Helmet: disable CSP for /api-docs so Swagger UI loads correctly
app.use((req, res, next) => {
  if (req.path.startsWith('/api-docs')) {
    return next(); // Skip helmet for Swagger UI
  }
  helmet()(req, res, next);
});

// Documentation
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Routes
app.use('/api', apiRoutes);

// Health Check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('SERVER ERROR:', err.message);
  console.error(err.stack);
  res.status(500).json({
    message: 'Internal Server Error',
    error: err.message,
    details: err.details || null
  });
});

app.listen(PORT, () => {
  console.log(`AzeoraCRM Admin API running on port ${PORT}`);
});
