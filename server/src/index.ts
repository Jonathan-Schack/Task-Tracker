import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import session from 'express-session';
import passport from 'passport';
import rateLimit from 'express-rate-limit';
import { config } from 'dotenv';
import path from 'path';

import { configurePassport } from './middleware/auth.js';
import { errorHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/auth.js';
import userRoutes from './routes/users.js';
import clientRoutes from './routes/clients.js';
import projectRoutes from './routes/projects.js';
import taskRoutes from './routes/tasks.js';
import templateRoutes from './routes/templates.js';
import timeEntryRoutes from './routes/timeEntries.js';
import dashboardRoutes from './routes/dashboard.js';
import webhookRoutes from './routes/webhooks.js';
import settingsRoutes from './routes/settings.js';
import tagRoutes from './routes/tags.js';
import clientPortalRoutes from './routes/clientPortal.js';
import projectAccessRoutes from './routes/projectAccess.js';
import searchRoutes from './routes/search.js';
import taskSubmissionsRoutes from './routes/taskSubmissions.js';
import auditLogsRoutes from './routes/auditLogs.js';
import backupsRoutes from './routes/backups.js';
import templateSetsRoutes from './routes/templateSets.js';
import embedRoutes from './routes/embed.js';
import appSettingsRoutes from './routes/appSettings.js';
import guideRoutes from './routes/guide.js';
import { initializeScheduler } from './jobs/scheduler.js';

config();

const app = express();
const PORT = process.env.PORT || 3001;
const isProduction = process.env.NODE_ENV === 'production';

// SECURITY: Require SESSION_SECRET in production
if (isProduction && !process.env.SESSION_SECRET) {
  console.error('FATAL: SESSION_SECRET environment variable is required in production');
  process.exit(1);
}

// Trust proxy for Railway
if (isProduction) {
  app.set('trust proxy', 1);
}

// SECURITY: Add security headers via helmet
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'", "https://accounts.google.com"],
    },
  },
  crossOriginEmbedderPolicy: false, // Allow embedding for OAuth
}));

// Stripe webhook needs raw body - must come before json middleware
app.use('/webhooks/stripe', express.raw({ type: 'application/json' }));

// SECURITY: Configure CORS with explicit origin whitelist
const getAllowedOrigins = (): string | string[] => {
  if (!isProduction) {
    return process.env.CLIENT_URL || 'http://localhost:5173';
  }
  // In production, use APP_URL or explicit CORS_ORIGINS list
  const corsOrigins = process.env.CORS_ORIGINS;
  if (corsOrigins) {
    return corsOrigins.split(',').map(o => o.trim());
  }
  // Default to APP_URL for same-origin (must be set in production)
  return process.env.APP_URL || 'http://localhost:5173';
};

app.use(cors({
  origin: getAllowedOrigins(),
  credentials: true
}));

// SECURITY: Rate limiting to prevent brute force and DoS attacks
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // 10 requests per window
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => {
    // Redirect to friendly rate limit page for browser requests
    res.redirect('/rate-limited');
  },
});

const publicApiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 30, // 30 requests per minute
  message: { error: 'Too many requests, please try again later' },
  standardHeaders: true,
  legacyHeaders: false,
});

const generalApiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 100, // 100 requests per minute
  message: { error: 'Too many requests, please try again later' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Apply rate limiters to specific routes
app.use('/auth', authLimiter);
app.use('/api/embed', publicApiLimiter);
app.use('/client-portal', publicApiLimiter);
app.use('/api/app-settings/theme', publicApiLimiter);
app.use('/api', generalApiLimiter);

// SECURITY: Limit request body size to prevent DoS
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Session configuration
app.use(session({
  secret: process.env.SESSION_SECRET || 'development-secret-change-in-production',
  resave: false,
  saveUninitialized: false,
  proxy: isProduction,
  cookie: {
    secure: isProduction,
    httpOnly: true,
    sameSite: isProduction ? 'strict' : 'lax', // Strict in production for CSRF protection
    maxAge: 24 * 60 * 60 * 1000 * 7 // 7 days
  }
}));

// Passport
configurePassport();
app.use(passport.initialize());
app.use(passport.session());

// API Routes
app.use('/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/clients', clientRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/templates', templateRoutes);
app.use('/api/time-entries', timeEntryRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/tags', tagRoutes);
app.use('/api/client-portal', clientPortalRoutes);
app.use('/api/project-access', projectAccessRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/task-submissions', taskSubmissionsRoutes);
app.use('/api/audit-logs', auditLogsRoutes);
app.use('/api/backups', backupsRoutes);
app.use('/api/template-sets', templateSetsRoutes);
app.use('/api/embed', embedRoutes);
app.use('/api/app-settings', appSettingsRoutes);
app.use('/api/guide', guideRoutes);
app.use('/webhooks', webhookRoutes);

// Serve static files in production
if (process.env.NODE_ENV === 'production') {
  const clientPath = path.join(__dirname, '../../client/dist');
  app.use(express.static(clientPath));
  app.get('*', (req, res) => {
    // Don't serve index.html for API routes
    if (req.path.startsWith('/api') || req.path.startsWith('/auth') || req.path.startsWith('/webhooks')) {
      return res.status(404).json({ error: 'Not found' });
    }

    // Allow framing for embed and client-portal routes (for GHL iframe embedding)
    // SECURITY: Configure FRAME_ANCESTORS env var with allowed domains (comma-separated)
    // Default to 'self' if not configured for security
    if (req.path.startsWith('/embed/') || req.path.startsWith('/client-portal')) {
      res.removeHeader('X-Frame-Options');
      const frameAncestors = process.env.FRAME_ANCESTORS || "'self'";
      res.setHeader('Content-Security-Policy', `frame-ancestors ${frameAncestors};`);
    }

    // Serve index.html for all client-side routes including client portal
    res.sendFile(path.join(clientPath, 'index.html'));
  });
}

// Error handler
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);

  // Initialize scheduled jobs
  initializeScheduler();
});

export default app;
