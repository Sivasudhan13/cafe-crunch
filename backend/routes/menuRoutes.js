import express from 'express';
import { S3Client, PutObjectCommand, ListBucketsCommand, CreateBucketCommand } from '@aws-sdk/client-s3';
import { db } from '../store/dbAdapter.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

const DEFAULT_HOME_SECTIONS = [
  { id: 'popular', title: 'Popular Right Now', subtitle: "Chef's top picks loved by Cafe Crunch regulars", badge: 'Trending', enabled: true, categories: [], productIds: [] },
  { id: 'deal-of-day', title: 'Deal of the Day', subtitle: 'Unbeatable daily value bundles & combos', badge: 'Deal of the Day', enabled: true, categories: ['Combos', 'Burgers'], productIds: [] },
  { id: 'special-offers', title: 'Special Offers', subtitle: 'Handpicked offers on wood-fired pizzas & sides', badge: 'Special Offer', enabled: true, categories: ['Pizzas', 'Sides & Fries'], productIds: [] },
  { id: 'special-of-day', title: 'Special of the Day', subtitle: "Today's signature kitchen creations", badge: 'Special of the Day', enabled: true, categories: ['Burgers', 'Pizzas'], productIds: [] },
  { id: 'burger-specials', title: 'Burger Specials', subtitle: 'Cast-iron smash patties & crispy paneer crunch', badge: 'Burger Special', enabled: true, categories: ['Burgers'], productIds: [] },
  { id: 'tea-coffee-specials', title: 'Tea & Coffee Specials', subtitle: 'Kulhad masala chai & 18-hour artisan cold brews', badge: 'Tea & Brews', enabled: true, categories: ['Tea & Chai', 'Coffee'], productIds: [] }
];

// Public Menu endpoint for Cafe Crunch Landing Page
router.get('/public/menu', async (req, res) => {
  try {
    const [categories, products, settingsList] = await Promise.all([
      db.find('categories', { active: true }, { sortOrder: 1 }),
      db.find('products', { available: true }),
      db.find('settings')
    ]);
    const rawCafe = settingsList[0] || { cafeName: 'Cafe Crunch' };
    const cafe = {
      ...rawCafe,
      cardStyle: rawCafe.cardStyle || 'rounded-bento',
      homeSections: Array.isArray(rawCafe.homeSections) && rawCafe.homeSections.length > 0
        ? rawCafe.homeSections
        : DEFAULT_HOME_SECTIONS
    };
    res.json({
      categories,
      products,
      cafe
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Categories CRUD
router.get('/categories', requireAuth, async (req, res) => {
  const categories = await db.find('categories', {}, { sortOrder: 1 });
  res.json(categories);
});

router.post('/categories', requireAuth, async (req, res) => {
  const { name, icon, sortOrder } = req.body;
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const created = await db.create('categories', {
    name,
    slug,
    icon: icon || 'Utensils',
    sortOrder: Number(sortOrder) || 0,
    active: true
  });
  res.status(201).json(created);
});

router.delete('/categories/:id', requireAuth, async (req, res) => {
  const deleted = await db.deleteById('categories', req.params.id);
  if (!deleted) return res.status(404).json({ error: 'Category not found' });
  res.json({ success: true });
});

// Products CRUD
router.get('/products', requireAuth, async (req, res) => {
  const products = await db.find('products');
  res.json(products);
});

router.post('/products', requireAuth, async (req, res) => {
  try {
    const p = req.body;
    const created = await db.create('products', {
      name: p.name,
      description: p.description || '',
      category: p.category || 'Burgers',
      price: Number(p.price) || 0,
      gstRate: Number(p.gstRate ?? 5),
      barcode: p.barcode || `CC${Date.now().toString().slice(-4)}`,
      image: p.image || 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600&q=80',
      stock: Number(p.stock ?? 50),
      lowStockThreshold: Number(p.lowStockThreshold ?? 10),
      isVeg: p.isVeg !== undefined ? Boolean(p.isVeg) : true,
      available: p.available !== undefined ? Boolean(p.available) : true,
      featuredOnSite: p.featuredOnSite !== undefined ? Boolean(p.featuredOnSite) : true,
      badge: p.badge || ''
    });
    res.status(201).json(created);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/products/:id', requireAuth, async (req, res) => {
  const updates = { ...req.body };
  if (updates.price !== undefined) updates.price = Number(updates.price);
  if (updates.gstRate !== undefined) updates.gstRate = Number(updates.gstRate);
  if (updates.stock !== undefined) updates.stock = Number(updates.stock);
  if (updates.lowStockThreshold !== undefined) updates.lowStockThreshold = Number(updates.lowStockThreshold);

  const updated = await db.updateById('products', req.params.id, updates);
  if (!updated) return res.status(404).json({ error: 'Product not found' });
  res.json(updated);
});

router.delete('/products/:id', requireAuth, async (req, res) => {
  const deleted = await db.deleteById('products', req.params.id);
  if (!deleted) return res.status(404).json({ error: 'Product not found' });
  res.json({ success: true });
});

// Product Image Upload to Tigris / S3 Storage
router.post('/upload-image', requireAuth, async (req, res) => {
  try {
    const { filename, contentType, base64 } = req.body;
    if (!base64) return res.status(400).json({ error: 'Image data is required' });

    const cleanBase64 = base64.replace(/^data:[^;]+;base64,/, '');
    const buffer = Buffer.from(cleanBase64, 'base64');
    const safeName = (filename || 'dish.jpg').replace(/[^a-zA-Z0-9._-]/g, '_');
    const key = `menu/${Date.now()}-${safeName}`;

    const endpoint = process.env.AWS_ENDPOINT_URL_S3 || 'https://t3.storage.dev';
    const s3 = new S3Client({
      region: process.env.AWS_REGION || 'auto',
      endpoint,
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || ''
      }
    });

    let bucket = process.env.S3_BUCKET || 'cafe-crunch-media';
    try {
      const buckets = await s3.send(new ListBucketsCommand({}));
      if (buckets.Buckets?.length > 0 && !buckets.Buckets.some((b) => b.Name === bucket)) {
        try {
          await s3.send(new CreateBucketCommand({ Bucket: bucket }));
        } catch {
          bucket = buckets.Buckets[0].Name;
        }
      }
    } catch {
      // proceed with configured bucket
    }

    await s3.send(new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: buffer,
      ContentType: contentType || 'image/jpeg',
      ACL: 'public-read'
    }));

    const publicUrl = `${endpoint.replace('https://', `https://${bucket}.`)}/${key}`;
    res.json({ url: publicUrl, bucket, key });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
