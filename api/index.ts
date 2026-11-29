import express from 'express';
import { createApiApp } from '../server/apiApp.ts';

const apiApp = createApiApp();
const app = express();

// Ensure /api prefix is present even if a rewrite strips it before reaching the serverless entry.
app.use((req, _res, next) => {
  if (req.url && !req.url.startsWith('/api')) {
    req.url = `/api${req.url === '/' ? '' : req.url}`;
  }
  next();
});

app.use(apiApp);

export default app;
