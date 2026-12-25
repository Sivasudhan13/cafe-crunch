import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['admin', 'manager', 'cashier', 'staff'], default: 'staff' },
  phone: { type: String, default: '' },
  salary: { type: Number, default: 15000 },
  joinDate: { type: String, default: () => new Date().toISOString().slice(0, 10) },
  perDayPay: { type: Number, default: 500 },
  bonus: { type: Number, default: 0 },
  leaveDeductionPerDay: { type: Number, default: 500 },
  active: { type: Boolean, default: true },
  permissions: {
    type: [String],
    default: ['pos', 'online_orders', 'bills', 'sticky_notes', 'attendance']
  }
}, { timestamps: true });

const categorySchema = new mongoose.Schema({
  name: { type: String, required: true },
  slug: { type: String, required: true },
  icon: { type: String, default: 'Utensils' },
  sortOrder: { type: Number, default: 0 },
  active: { type: Boolean, default: true }
}, { timestamps: true });

const productSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String, default: '' },
  category: { type: String, required: true },
  price: { type: Number, required: true },
  gstRate: { type: Number, default: 5 },
  barcode: { type: String, default: '' },
  image: { type: String, default: '' },
  stock: { type: Number, default: 50 },
  lowStockThreshold: { type: Number, default: 10 },
  isVeg: { type: Boolean, default: true },
  available: { type: Boolean, default: true },
  featuredOnSite: { type: Boolean, default: true },
  badge: { type: String, default: '' }
}, { timestamps: true });

const billItemSchema = new mongoose.Schema({
  productId: String,
  name: String,
  price: Number,
  qty: Number,
  gstRate: { type: Number, default: 5 },
  total: Number
}, { _id: false });

const billSchema = new mongoose.Schema({
  billNumber: { type: String, required: true, unique: true },
  type: { type: String, enum: ['table', 'counter', 'online'], default: 'counter' },
  tableNumber: { type: String, default: '' },
  customerName: { type: String, default: 'Walk-in Customer' },
  customerPhone: { type: String, default: '' },
  customerId: { type: String, default: '' },
  items: [billItemSchema],
  subtotal: { type: Number, required: true },
  discountType: { type: String, enum: ['flat', 'percent'], default: 'flat' },
  discountValue: { type: Number, default: 0 },
  discountAmount: { type: Number, default: 0 },
  gstAmount: { type: Number, default: 0 },
  grandTotal: { type: Number, required: true },
  paymentMethod: { type: String, enum: ['cash', 'upi', 'card', 'khata'], default: 'cash' },
  paymentStatus: { type: String, enum: ['paid', 'due', 'partial'], default: 'paid' },
  status: { type: String, enum: ['completed', 'held', 'cancelled'], default: 'completed' },
  kotPrinted: { type: Boolean, default: false },
  createdBy: { type: String, default: 'Admin' },
  offlineSynced: { type: Boolean, default: false },
  notes: { type: String, default: '' }
}, { timestamps: true });

const onlineOrderSchema = new mongoose.Schema({
  orderNumber: { type: String, required: true, unique: true },
  customerName: { type: String, required: true },
  customerPhone: { type: String, required: true },
  orderType: { type: String, enum: ['dine-in', 'takeaway', 'delivery'], default: 'takeaway' },
  tableNumber: { type: String, default: '' },
  address: { type: String, default: '' },
  items: [billItemSchema],
  subtotal: { type: Number, required: true },
  gstAmount: { type: Number, default: 0 },
  grandTotal: { type: Number, required: true },
  paymentMethod: { type: String, enum: ['cash', 'upi', 'card', 'cod'], default: 'cod' },
  status: {
    type: String,
    enum: ['pending', 'accepted', 'preparing', 'ready', 'completed', 'cancelled'],
    default: 'pending'
  },
  billId: { type: String, default: '' },
  notes: { type: String, default: '' }
}, { timestamps: true });

const customerSchema = new mongoose.Schema({
  name: { type: String, required: true },
  phone: { type: String, required: true },
  email: { type: String, default: '' },
  password: { type: String, default: '' },
  address: { type: String, default: '' },
  landmark: { type: String, default: '' },
  pincode: { type: String, default: '' },
  khataBalance: { type: Number, default: 0 },
  totalSpent: { type: Number, default: 0 },
  visits: { type: Number, default: 0 },
  lastVisit: { type: Date, default: Date.now },
  notes: { type: String, default: '' }
}, { timestamps: true });

const supplierSchema = new mongoose.Schema({
  name: { type: String, required: true },
  contactPerson: { type: String, default: '' },
  phone: { type: String, required: true },
  email: { type: String, default: '' },
  category: { type: String, default: 'Ingredients' },
  gstin: { type: String, default: '' },
  balanceDue: { type: Number, default: 0 }
}, { timestamps: true });

const purchaseSchema = new mongoose.Schema({
  invoiceNumber: { type: String, required: true },
  supplierId: { type: String, default: '' },
  supplierName: { type: String, required: true },
  items: [{
    productId: String,
    name: String,
    qty: Number,
    unitCost: Number,
    total: Number
  }],
  totalAmount: { type: Number, required: true },
  paymentStatus: { type: String, enum: ['paid', 'pending'], default: 'paid' },
  date: { type: Date, default: Date.now }
}, { timestamps: true });

const stickyNoteSchema = new mongoose.Schema({
  title: { type: String, required: true },
  content: { type: String, default: '' },
  color: { type: String, default: 'amber' },
  pinned: { type: Boolean, default: false },
  author: { type: String, default: 'Admin' }
}, { timestamps: true });

const attendanceSchema = new mongoose.Schema({
  staffId: { type: String, required: true },
  staffName: { type: String, required: true },
  date: { type: String, required: true },
  checkIn: { type: String, default: '' },
  checkOut: { type: String, default: '' },
  status: { type: String, enum: ['present', 'absent', 'half-day', 'leave'], default: 'present' },
  notes: { type: String, default: '' }
}, { timestamps: true });

const expenseSchema = new mongoose.Schema({
  title: { type: String, required: true },
  category: { type: String, default: 'Operations' },
  amount: { type: Number, required: true },
  type: { type: String, enum: ['expense', 'income'], default: 'expense' },
  paymentMethod: { type: String, default: 'cash' },
  date: { type: Date, default: Date.now },
  notes: { type: String, default: '' }
}, { timestamps: true });

const settingsSchema = new mongoose.Schema({
  cafeName: { type: String, default: 'Cafe Crunch' },
  tagline: { type: String, default: 'Craft Burgers, Wood-Fired Pizzas & Artisan Brews' },
  address: { type: String, default: 'SF/285/3C, Kaliamman Kovil Street, 15 Velampalayam Main Rd, Velampalayam, Tiruppur, Tamil Nadu 641652' },
  phone: { type: String, default: '+91 98765 43210' },
  email: { type: String, default: 'hello@cafecrunch.in' },
  gstin: { type: String, default: '29AABCC1234D1Z5' },
  defaultGstRate: { type: Number, default: 5 },
  printerWidth: { type: String, enum: ['58mm', '80mm'], default: '80mm' },
  receiptHeader: { type: String, default: 'Thank you for dining with Cafe Crunch!' },
  receiptFooter: { type: String, default: 'Visit again! Follow @cafecrunch.in' },
  upiId: { type: String, default: 'cafecrunch@upi' },
  tablesCount: { type: Number, default: 12 },
  openingTime: { type: String, default: '10:00' },
  closingTime: { type: String, default: '23:30' },
  openDays: { type: [String], default: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] },
  shopStatusOverride: { type: String, enum: ['auto', 'open', 'closed'], default: 'auto' },
  cardStyle: { type: String, default: 'rounded-bento' },
  homeSections: { type: Array, default: [] }
}, { timestamps: true });

const genericBusinessSchema = new mongoose.Schema({}, { strict: false, timestamps: true });

export const Models = {
  users: mongoose.models.User || mongoose.model('User', userSchema),
  categories: mongoose.models.Category || mongoose.model('Category', categorySchema),
  products: mongoose.models.Product || mongoose.model('Product', productSchema),
  bills: mongoose.models.Bill || mongoose.model('Bill', billSchema),
  onlineOrders: mongoose.models.OnlineOrder || mongoose.model('OnlineOrder', onlineOrderSchema),
  customers: mongoose.models.Customer || mongoose.model('Customer', customerSchema),
  suppliers: mongoose.models.Supplier || mongoose.model('Supplier', supplierSchema),
  purchases: mongoose.models.Purchase || mongoose.model('Purchase', purchaseSchema),
  stickyNotes: mongoose.models.StickyNote || mongoose.model('StickyNote', stickyNoteSchema),
  attendance: mongoose.models.Attendance || mongoose.model('Attendance', attendanceSchema),
  expenses: mongoose.models.Expense || mongoose.model('Expense', expenseSchema),
  settings: mongoose.models.Settings || mongoose.model('Settings', settingsSchema),
  crmLeads: mongoose.models.CrmLead || mongoose.model('CrmLead', genericBusinessSchema),
  erpTransfers: mongoose.models.ErpTransfer || mongoose.model('ErpTransfer', genericBusinessSchema),
  erpJobCards: mongoose.models.ErpJobCard || mongoose.model('ErpJobCard', genericBusinessSchema),
  salaryPayouts: mongoose.models.SalaryPayout || mongoose.model('SalaryPayout', genericBusinessSchema),
  projects: mongoose.models.Project || mongoose.model('Project', genericBusinessSchema),
  helpdeskTickets: mongoose.models.HelpdeskTicket || mongoose.model('HelpdeskTicket', genericBusinessSchema),
  reviews: mongoose.models.Review || mongoose.model('Review', genericBusinessSchema)
};
