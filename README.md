# Cafe Crunch — MERN Stack & Cafe Crunch POS

Developed by **INMY**.

## Structure
- `backend/` — Express + Mongoose API (port `5050`, MongoDB with automatic JSON fallback)
- `frontend/` — Cafe Crunch Customer Website (White/Dark Theme, Bento Grid, Menu, Combos, Wishlist, COD Checkout, Auto Track Order, Reviews)
- `admin/` — Cafe Crunch POS, Admin Dashboard, Staff Portal & Business Tools

## Environment Setup
Copy `.env.example` to `.env` in each folder and configure:
- `backend/.env`: `PORT`, `MONGO_URI`, `JWT_SECRET`
- `frontend/.env`: `VITE_API_URL`
- `admin/.env`: `VITE_API_URL`, `VITE_FRONTEND_URL`

## Production Build & Run
```bash
# 1. Backend
cd backend && npm install --omit=dev && npm start

# 2. Frontend
cd frontend && npm install && npm run build

# 3. Admin & POS
cd admin && npm install && npm run build
```
