# Deployment Guide — Quizify

## 1. Database (MongoDB Atlas)
1. Create a MongoDB Atlas cluster and database user.
2. Allow network access (Render egress IPs or `0.0.0.0/0` for development).
3. Copy the connection string into `MONGODB_URI`.

## 2. Backend Hosting (Render)
Configured via [render.yaml](../render.yaml):
1. Connect the repository in Render as a **Web Service** (or Blueprint).
2. Root directory: `server`, Start command: `npm start`, Health check path: `/api/health`.
3. Set environment variables:
   - `NODE_ENV=production`
   - `MONGODB_URI=<your-atlas-uri>`
   - `JWT_SECRET=<strong-random-secret>`
   - `CLIENT_URL=https://<your-vercel-domain>`

## 3. Frontend Hosting (Vercel)
Configured via [client/vercel.json](../client/vercel.json):
1. Import the repository in Vercel with Root Directory set to `client`.
2. Framework Preset: `Vite`, Build Command: `npm run build`, Output Directory: `dist`.
3. Set environment variable:
   - `VITE_API_URL=https://<your-render-service>.onrender.com`
