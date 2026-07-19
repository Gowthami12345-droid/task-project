const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');

const authRoutes = require('./routes/auth.routes');
const taskRoutes = require('./routes/task.routes');
const { notFoundHandler, errorConverter, errorHandler } = require('./middleware/errorHandler');
const logger = require('./utils/logger');

const app = express();

// Security headers
app.use(helmet());

// CORS -- credentials:true + an explicit origin are required for the httpOnly
// auth cookie to be sent/received cross-origin (a wildcard "*" origin cannot
// be combined with credentials per the CORS spec / browser enforcement).
const corsOrigin = process.env.CORS_ORIGIN || 'http://localhost:5173';
app.use(
  cors({
    origin: corsOrigin === '*' ? true : corsOrigin.split(','),
    credentials: true
  })
);

// Body parsing
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// HTTP request logging -> piped into winston
app.use(
  morgan('combined', {
    stream: { write: (message) => logger.http ? logger.http(message.trim()) : logger.info(message.trim()) }
  })
);

// Health check
app.get('/health', (req, res) => {
  res.status(200).json({ success: true, message: 'API is healthy', timestamp: new Date().toISOString() });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/tasks', taskRoutes);

// 404 + error handling (order matters: notFound -> converter -> handler)
app.use(notFoundHandler);
app.use(errorConverter);
app.use(errorHandler);

module.exports = app;
