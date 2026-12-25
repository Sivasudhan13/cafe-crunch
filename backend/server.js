import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { connectDB, db } from './store/dbAdapter.js';
import { seedDatabase } from './store/seedData.js';
import authRoutes from './routes/authRoutes.js';
import menuRoutes from './routes/menuRoutes.js';
import posRoutes from './routes/posRoutes.js';
import operationsRoutes from './routes/operationsRoutes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '.env') });

const app = express();
const PORT = process.env.PORT || 5050;

const allowedOrigins = [process.env.FRONTEND_URL, process.env.ADMIN_URL].filter(Boolean);
app.use(cors({
  origin: (origin, cb) => {
    if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
      return cb(null, true);
    }
    return cb(null, true);
  }
}));
app.use(express.json({ limit: '5mb' }));

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'Cafe Crunch MERN API',
    database: db.isMongo() ? 'MongoDB' : 'JSON Fallback Store',
    timestamp: new Date().toISOString()
  });
});

app.use('/api', authRoutes);
app.use('/api', menuRoutes);
app.use('/api', posRoutes);
app.use('/api', operationsRoutes);

async function start() {
  await connectDB();
  await seedDatabase();
  app.listen(PORT, () => {
    console.log(`🚀 Cafe Crunch Backend running on http://localhost:${PORT}`);
  });
}

start();
