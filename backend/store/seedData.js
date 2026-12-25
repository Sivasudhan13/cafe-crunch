import bcrypt from 'bcryptjs';
import { db } from './dbAdapter.js';

export async function seedDatabase() {
  const userCount = await db.count('users');
  if (userCount === 0) {
    const adminPassword = await bcrypt.hash('admin123', 10);
    const staffPassword = await bcrypt.hash('staff123', 10);

    await db.create('users', {
      name: 'Arjun Mehta (Owner)',
      email: 'admin@cafecrunch.in',
      password: adminPassword,
      role: 'admin',
      phone: '+91 98765 43210',
      salary: 0,
      active: true,
      permissions: [
        'dashboard', 'pos', 'online_orders', 'menu', 'inventory',
        'customers', 'whatsapp', 'purchases', 'bills', 'reports',
        'sticky_notes', 'business_tools', 'settings', 'staff'
      ]
    });

    await db.create('users', {
      name: 'Priya Sharma (Cashier)',
      email: 'staff@cafecrunch.in',
      password: staffPassword,
      role: 'cashier',
      phone: '+91 98765 11223',
      salary: 18000,
      active: true,
      permissions: ['pos', 'online_orders', 'bills', 'customers', 'sticky_notes', 'attendance']
    });

    await db.create('users', {
      name: 'Karthik Raj (Barista & Chef)',
      email: 'karthik@cafecrunch.in',
      password: staffPassword,
      role: 'staff',
      phone: '+91 98765 33445',
      salary: 16500,
      active: true,
      permissions: ['pos', 'online_orders', 'sticky_notes', 'attendance']
    });
  }

  const settingsCount = await db.count('settings');
  if (settingsCount === 0) {
    await db.create('settings', {
      cafeName: 'Cafe Crunch',
      tagline: 'Craft Burgers, Wood-Fired Pizzas & Artisan Brews',
      address: 'SF/285/3C, Kaliamman Kovil Street, 15 Velampalayam Main Rd, Velampalayam, Tiruppur, Tamil Nadu 641652',
      phone: '+91 98765 43210',
      email: 'hello@cafecrunch.in',
      gstin: '29AABCC1234D1Z5',
      defaultGstRate: 5,
      printerWidth: '80mm',
      receiptHeader: 'CAFE CRUNCH - Freshly Crafted Everyday',
      receiptFooter: 'Thank you for dining with us! Visit again.',
      upiId: 'cafecrunch@okaxis',
      tablesCount: 12
    });
  }

  const catCount = await db.count('categories');
  if (catCount === 0) {
    const cats = [
      { name: 'Burgers', slug: 'burgers', icon: 'Flame', sortOrder: 1, active: true },
      { name: 'Pizzas', slug: 'pizzas', icon: 'Pizza', sortOrder: 2, active: true },
      { name: 'Coffee', slug: 'coffee', icon: 'Coffee', sortOrder: 3, active: true },
      { name: 'Tea & Chai', slug: 'tea', icon: 'CupSoda', sortOrder: 4, active: true },
      { name: 'Sides & Fries', slug: 'sides', icon: 'Utensils', sortOrder: 5, active: true },
      { name: 'Combos', slug: 'combos', icon: 'Sparkles', sortOrder: 6, active: true }
    ];
    for (const c of cats) await db.create('categories', c);
  }

  const prodCount = await db.count('products');
  if (prodCount === 0) {
    const products = [
      {
        name: 'Crunch Smash Double Burger',
        description: 'Double smashed crispy patty, aged cheddar, caramelized onions & house crunch sauce on brioche.',
        category: 'Burgers',
        price: 229,
        gstRate: 5,
        barcode: 'CC1001',
        image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600&q=80',
        stock: 45,
        lowStockThreshold: 10,
        isVeg: false,
        available: true,
        featuredOnSite: true,
        badge: 'Bestseller'
      },
      {
        name: 'Peri-Peri Paneer Crunch Burger',
        description: 'Crispy herb-crusted paneer steak, smoky peri-peri mayo, jalapeños & iceberg lettuce.',
        category: 'Burgers',
        price: 199,
        gstRate: 5,
        barcode: 'CC1002',
        image: 'https://images.unsplash.com/photo-1550547660-d9450f859349?w=600&q=80',
        stock: 38,
        lowStockThreshold: 10,
        isVeg: true,
        available: true,
        featuredOnSite: true,
        badge: 'Chef Special'
      },
      {
        name: 'Classic Margherita Wood-Fired',
        description: 'San Marzano tomato base, fresh buffalo mozzarella, basil leaves & extra virgin olive oil.',
        category: 'Pizzas',
        price: 299,
        gstRate: 5,
        barcode: 'CC2001',
        image: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=600&q=80',
        stock: 30,
        lowStockThreshold: 8,
        isVeg: true,
        available: true,
        featuredOnSite: true,
        badge: 'Popular'
      },
      {
        name: 'Smoked Pepperoni & Jalapeño Pizza',
        description: 'Hand-stretched sourdough crust topped with smoked pepperoni, mozzarella & pickled jalapeños.',
        category: 'Pizzas',
        price: 389,
        gstRate: 5,
        barcode: 'CC2002',
        image: 'https://images.unsplash.com/photo-1628840042765-356cda07504e?w=600&q=80',
        stock: 22,
        lowStockThreshold: 8,
        isVeg: false,
        available: true,
        featuredOnSite: true,
        badge: 'Spicy'
      },
      {
        name: 'Signature Hazelnut Espresso',
        description: 'Double-shot 100% Arabica espresso infused with roasted hazelnut & velvety micro-foam.',
        category: 'Coffee',
        price: 159,
        gstRate: 5,
        barcode: 'CC3001',
        image: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=600&q=80',
        stock: 80,
        lowStockThreshold: 15,
        isVeg: true,
        available: true,
        featuredOnSite: true,
        badge: 'Must Try'
      },
      {
        name: 'Iced Caramel Cold Brew',
        description: '18-hour slow-steeped cold brew over crystal ice with salted caramel cream float.',
        category: 'Coffee',
        price: 179,
        gstRate: 5,
        barcode: 'CC3002',
        image: 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=600&q=80',
        stock: 60,
        lowStockThreshold: 12,
        isVeg: true,
        available: true,
        featuredOnSite: true,
        badge: 'Chilled'
      },
      {
        name: 'Kadak Masala Kulhad Chai',
        description: 'Assam CTC brewed with crushed ginger, cardamom, cinnamon & served in earthen kulhad.',
        category: 'Tea & Chai',
        price: 79,
        gstRate: 5,
        barcode: 'CC4001',
        image: 'https://images.unsplash.com/photo-1571934811356-5cc061b6821f?w=600&q=80',
        stock: 100,
        lowStockThreshold: 20,
        isVeg: true,
        available: true,
        featuredOnSite: true,
        badge: 'Classic'
      },
      {
        name: 'Peach & Mint Iced Tea',
        description: 'Freshly brewed Ceylon black tea shaken with ripe peach nectar & garden mint.',
        category: 'Tea & Chai',
        price: 119,
        gstRate: 5,
        barcode: 'CC4002',
        image: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=600&q=80',
        stock: 55,
        lowStockThreshold: 10,
        isVeg: true,
        available: true,
        featuredOnSite: true,
        badge: 'Refreshing'
      },
      {
        name: 'Truffle Parmesan Loaded Fries',
        description: 'Crispy skin-on fries tossed in white truffle oil, aged parmesan & garlic aioli dip.',
        category: 'Sides & Fries',
        price: 149,
        gstRate: 5,
        barcode: 'CC5001',
        image: 'https://images.unsplash.com/photo-1576107232684-1279f390859f?w=600&q=80',
        stock: 7,
        lowStockThreshold: 10,
        isVeg: true,
        available: true,
        featuredOnSite: true,
        badge: 'Crispy'
      },
      {
        name: 'Crunch Burger + Cold Brew Combo',
        description: 'Any Signature Burger paired with Iced Caramel Cold Brew & Salted Fries.',
        category: 'Combos',
        price: 349,
        gstRate: 5,
        barcode: 'CC6001',
        image: 'https://images.unsplash.com/photo-1594212699903-ec8a3eca50f5?w=600&q=80',
        stock: 25,
        lowStockThreshold: 5,
        isVeg: true,
        available: true,
        featuredOnSite: true,
        badge: 'Save 20%'
      }
    ];
    for (const p of products) await db.create('products', p);
  }

  const custCount = await db.count('customers');
  if (custCount === 0) {
    await db.create('customers', {
      name: 'Rahul Verma',
      phone: '9876501234',
      email: 'rahul.v@example.com',
      khataBalance: 650,
      totalSpent: 3420,
      visits: 8,
      notes: 'Regular evening coffee & burger order'
    });
    await db.create('customers', {
      name: 'Sneha Nair',
      phone: '9845098765',
      email: 'sneha@example.com',
      khataBalance: 0,
      totalSpent: 2150,
      visits: 5,
      notes: 'Prefers oat milk latte'
    });
    await db.create('customers', {
      name: 'Vikram Aditya',
      phone: '9900112233',
      email: 'vikram@example.com',
      khataBalance: 1240,
      totalSpent: 5890,
      visits: 12,
      notes: 'Corporate team lunch Khata'
    });
  }

  const supCount = await db.count('suppliers');
  if (supCount === 0) {
    await db.create('suppliers', {
      name: 'FreshBake Artisan Buns & Dough',
      contactPerson: 'Suresh Kumar',
      phone: '9880123456',
      email: 'orders@freshbake.in',
      category: 'Bakery',
      gstin: '29AABCF1111A1Z1',
      balanceDue: 4500
    });
    await db.create('suppliers', {
      name: 'Coorg Roast Coffee Co.',
      contactPerson: 'Meera Gowda',
      phone: '9844556677',
      email: 'supply@coorgroast.in',
      category: 'Beverages',
      gstin: '29AABCC8888B1Z2',
      balanceDue: 0
    });
  }

  const noteCount = await db.count('stickyNotes');
  if (noteCount === 0) {
    await db.create('stickyNotes', {
      title: 'Restock Truffle Fries & Cheese',
      content: 'Truffle Parmesan Fries stock is below 10. Order 20kg fries + mozzarella from FreshBake before 5 PM.',
      color: 'amber',
      pinned: true,
      author: 'Arjun Mehta (Owner)'
    });
    await db.create('stickyNotes', {
      title: 'Weekend Happy Hour 4-7 PM',
      content: '15% off on Iced Cold Brew & Kulhad Chai combos. Use POS flat/percent discount.',
      color: 'emerald',
      pinned: true,
      author: 'Priya Sharma (Cashier)'
    });
    await db.create('stickyNotes', {
      title: 'Table 4 Reservation',
      content: 'Group of 6 arriving at 7:30 PM for birthday pizza & burgers.',
      color: 'sky',
      pinned: false,
      author: 'Karthik Raj'
    });
  }

  const billCount = await db.count('bills');
  if (billCount === 0) {
    await db.create('bills', {
      billNumber: 'CC-2026-1001',
      type: 'table',
      tableNumber: 'T-03',
      customerName: 'Sneha Nair',
      customerPhone: '9845098765',
      items: [
        { productId: 'seed-1', name: 'Classic Margherita Wood-Fired', price: 299, qty: 1, gstRate: 5, total: 299 },
        { productId: 'seed-2', name: 'Signature Hazelnut Espresso', price: 159, qty: 2, gstRate: 5, total: 318 }
      ],
      subtotal: 617,
      discountType: 'flat',
      discountValue: 0,
      discountAmount: 0,
      gstAmount: 30.85,
      grandTotal: 647.85,
      paymentMethod: 'upi',
      paymentStatus: 'paid',
      status: 'completed',
      kotPrinted: true,
      createdBy: 'Priya Sharma (Cashier)'
    });
    await db.create('bills', {
      billNumber: 'CC-2026-1002',
      type: 'counter',
      tableNumber: '',
      customerName: 'Rahul Verma',
      customerPhone: '9876501234',
      items: [
        { productId: 'seed-3', name: 'Crunch Smash Double Burger', price: 229, qty: 2, gstRate: 5, total: 458 },
        { productId: 'seed-4', name: 'Kadak Masala Kulhad Chai', price: 79, qty: 2, gstRate: 5, total: 158 }
      ],
      subtotal: 616,
      discountType: 'percent',
      discountValue: 5,
      discountAmount: 30.8,
      gstAmount: 29.26,
      grandTotal: 614.46,
      paymentMethod: 'cash',
      paymentStatus: 'paid',
      status: 'completed',
      kotPrinted: true,
      createdBy: 'Arjun Mehta (Owner)'
    });
  }

  const orderCount = await db.count('onlineOrders');
  if (orderCount === 0) {
    await db.create('onlineOrders', {
      orderNumber: 'ORD-5001',
      customerName: 'Ananya Krishnan',
      customerPhone: '9845123456',
      orderType: 'takeaway',
      tableNumber: '',
      items: [
        { productId: 'seed-1', name: 'Peri-Peri Paneer Crunch Burger', price: 199, qty: 2, gstRate: 5, total: 398 },
        { productId: 'seed-2', name: 'Iced Caramel Cold Brew', price: 179, qty: 1, gstRate: 5, total: 179 }
      ],
      subtotal: 577,
      gstAmount: 28.85,
      grandTotal: 605.85,
      paymentMethod: 'upi',
      status: 'pending',
      notes: 'Extra peri-peri dip please'
    });
  }

  const expCount = await db.count('expenses');
  if (expCount === 0) {
    await db.create('expenses', {
      title: 'Daily Milk & Fresh Produce',
      category: 'Ingredients',
      amount: 1450,
      type: 'expense',
      paymentMethod: 'upi',
      notes: 'Morning vendor delivery'
    });
  }

  const revCount = await db.count('reviews');
  if (revCount === 0) {
    await db.create('reviews', {
      customerName: 'Sneha Nair',
      billNumber: 'CC-2026-1001',
      rating: 5,
      comment: 'Wood-fired Margherita and Hazelnut Espresso were super fresh and crispy!',
      isPublic: true
    });
    await db.create('reviews', {
      customerName: 'Karthik M',
      billNumber: 'CC-2026-1002',
      rating: 4.5,
      comment: 'Loved the Smash Double Burger & Kulhad Chai combo. Fast COD delivery.',
      isPublic: true
    });
    await db.create('reviews', {
      customerName: 'Arun Kumar',
      billNumber: '',
      rating: 3.5,
      comment: 'Fries could be a bit hotter on delivery, burger was great.',
      isPublic: false
    });
  }
}
