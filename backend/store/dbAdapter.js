import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import mongoose from 'mongoose';
import { Models } from '../models/Schemas.js';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_FILE = path.join(DATA_DIR, 'store.json');

let useMongo = false;
let memoryStore = {
  users: [],
  categories: [],
  products: [],
  bills: [],
  onlineOrders: [],
  customers: [],
  suppliers: [],
  purchases: [],
  stickyNotes: [],
  attendance: [],
  expenses: [],
  settings: []
};

export async function connectDB() {
  const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/cafe_crunch';
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 6000 });
    useMongo = true;
    console.log('✅ Connected to MongoDB:', uri);
  } catch (err) {
    useMongo = false;
    console.log('⚠️ MongoDB not running locally; using persistent JSON fallback store at data/store.json');
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(STORE_FILE)) {
      try {
        const raw = fs.readFileSync(STORE_FILE, 'utf-8');
        memoryStore = { ...memoryStore, ...JSON.parse(raw) };
      } catch {
        saveFileStore();
      }
    } else {
      saveFileStore();
    }
  }
}

function saveFileStore() {
  if (useMongo) return;
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(STORE_FILE, JSON.stringify(memoryStore, null, 2));
}

function matchesFilter(doc, filter = {}) {
  return Object.entries(filter).every(([k, v]) => {
    if (v === undefined) return true;
    return doc[k] === v;
  });
}

export const db = {
  isMongo: () => useMongo,

  async find(collection, filter = {}, sort = { createdAt: -1 }) {
    if (useMongo) {
      const docs = await Models[collection].find(filter).sort(sort).lean();
      return docs.map(d => ({ ...d, _id: String(d._id) }));
    }
    let list = [...(memoryStore[collection] || [])].filter(d => matchesFilter(d, filter));
    if (sort && sort.createdAt === -1) {
      list.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    } else if (sort && sort.sortOrder === 1) {
      list.sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
    }
    return list;
  },

  async findOne(collection, filter = {}) {
    if (useMongo) {
      const doc = await Models[collection].findOne(filter).lean();
      return doc ? { ...doc, _id: String(doc._id) } : null;
    }
    return (memoryStore[collection] || []).find(d => matchesFilter(d, filter)) || null;
  },

  async findById(collection, id) {
    if (useMongo) {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const doc = await Models[collection].findById(id).lean();
      return doc ? { ...doc, _id: String(doc._id) } : null;
    }
    return (memoryStore[collection] || []).find(d => d._id === id) || null;
  },

  async create(collection, data) {
    if (useMongo) {
      const doc = await Models[collection].create(data);
      const obj = doc.toObject();
      return { ...obj, _id: String(obj._id) };
    }
    const now = new Date().toISOString();
    const record = {
      _id: crypto.randomBytes(12).toString('hex'),
      ...data,
      createdAt: data.createdAt || now,
      updatedAt: now
    };
    if (!memoryStore[collection]) memoryStore[collection] = [];
    memoryStore[collection].push(record);
    saveFileStore();
    return record;
  },

  async updateById(collection, id, updates) {
    if (useMongo) {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const doc = await Models[collection].findByIdAndUpdate(id, updates, { new: true }).lean();
      return doc ? { ...doc, _id: String(doc._id) } : null;
    }
    const list = memoryStore[collection] || [];
    const idx = list.findIndex(d => d._id === id);
    if (idx === -1) return null;
    list[idx] = { ...list[idx], ...updates, updatedAt: new Date().toISOString() };
    saveFileStore();
    return list[idx];
  },

  async deleteById(collection, id) {
    if (useMongo) {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const doc = await Models[collection].findByIdAndDelete(id).lean();
      return doc ? { ...doc, _id: String(doc._id) } : null;
    }
    const list = memoryStore[collection] || [];
    const idx = list.findIndex(d => d._id === id);
    if (idx === -1) return null;
    const [removed] = list.splice(idx, 1);
    saveFileStore();
    return removed;
  },

  async count(collection, filter = {}) {
    if (useMongo) {
      return await Models[collection].countDocuments(filter);
    }
    return (memoryStore[collection] || []).filter(d => matchesFilter(d, filter)).length;
  }
};
