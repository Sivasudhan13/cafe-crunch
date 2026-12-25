const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5050/api';

export async function fetchPublicMenu() {
  const res = await fetch(`${API_BASE}/public/menu`);
  if (!res.ok) throw new Error('Failed to load menu');
  return res.json();
}

export async function placeOnlineOrder(payload) {
  const res = await fetch(`${API_BASE}/public/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Order failed');
  return data;
}

export async function trackOnlineOrder(orderNumber) {
  const res = await fetch(`${API_BASE}/public/orders/${encodeURIComponent(orderNumber)}`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Order not found');
  return data;
}

export async function fetchPublicInvoice(billNumber) {
  const res = await fetch(`${API_BASE}/public/invoice/${encodeURIComponent(billNumber)}`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Invoice not found');
  return data;
}

export function getCustomerToken() {
  return localStorage.getItem('cc_customer_token') || '';
}

export async function customerRegister(payload) {
  const res = await fetch(`${API_BASE}/public/customer/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Registration failed');
  return data;
}

export async function customerLogin(payload) {
  const res = await fetch(`${API_BASE}/public/customer/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Login failed');
  return data;
}

export async function fetchCustomerProfile() {
  const token = getCustomerToken();
  if (!token) return null;
  const res = await fetch(`${API_BASE}/public/customer/me`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  if (!res.ok) return null;
  return res.json();
}

export async function customerPhoneLogin(payload) {
  const res = await fetch(`${API_BASE}/public/customer/phone-login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Login failed');
  return data;
}

export async function updateCustomerAddress(payload) {
  const token = getCustomerToken();
  const res = await fetch(`${API_BASE}/public/customer/address`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to update address');
  return data;
}

export async function fetchCustomerOrders(phone) {
  if (!phone) return [];
  const res = await fetch(`${API_BASE}/public/customer/orders?phone=${encodeURIComponent(phone)}`);
  if (!res.ok) return [];
  return res.json();
}

export async function fetchPublicReviews() {
  const res = await fetch(`${API_BASE}/public/reviews`);
  if (!res.ok) return [];
  return res.json();
}

export async function submitPublicReview(payload) {
  const res = await fetch(`${API_BASE}/public/reviews`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to submit review');
  return data;
}
