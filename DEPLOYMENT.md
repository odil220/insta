# Deploying LuxeSocial to Render.com

This guide will help you deploy your social media app to Render.com so your friends can join!

## Prerequisites
- A [GitHub](https://github.com) account
- A [Render.com](https://render.com) account (free)

## Step 1: Push Your Code to GitHub

1. Create a new repository on GitHub:
   - Go to https://github.com/new
   - Name it `luxesocial`
   - Make it Public
   - Click "Create repository"

2. In your terminal, navigate to your project and run:
   ```bash
   git init
   git add .
   git commit -m "Initial commit - LuxeSocial app"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/luxesocial.git
   git push -u origin main
   ```

## Step 2: Deploy MongoDB Database

Render offers a free MongoDB addon:

1. Go to https://dashboard.render.com
2. Click "New" → "Database"
3. Select "MongoDB"
4. Configure:
   - Name: `luxesocial-db`
   - Plan: Free (scroll down to find free tier)
5. Click "Create Database"
6. Wait for it to provision (green status)

## Step 3: Deploy Backend API

1. Go to https://dashboard.render.com
2. Click "New" → "Web Service"
3. Connect your GitHub repository
4. Configure:
   - Name: `luxesocial-api`
   - Environment: `Node`
   - Build Command: `npm install`
   - Start Command: `npm start`
5. In "Environment Variables", add:
   - `NODE_ENV`: `production`
   - `PORT`: `5000`
   - `MONGODB_URI`: (copy from your MongoDB database page - looks like `mongodb://...`)
   - `JWT_SECRET`: (create a random string, e.g., `your-secret-key-123`)
   - `ENCRYPTION_KEY`: (create a 32-character random string)
   - `FRONTEND_URL`: (you'll add this later)
6. Click "Create Web Service"

## Step 4: Deploy Frontend

1. Go to https://dashboard.render.com
2. Click "New" → "Web Service"
3. Connect your GitHub repository
4. Configure:
   - Name: `luxesocial-web`
   - Environment: `Node`
   - Build Command: `cd frontend && npm install && npm run build`
   - Start Command: `npm start`
5. In "Environment Variables", add:
   - `NEXT_PUBLIC_API_URL`: (your backend URL, e.g., `https://luxesocial-api.onrender.com/api`)
   - `NEXT_PUBLIC_SOCKET_URL`: (your backend URL, e.g., `https://luxesocial-api.onrender.com`)
6. Click "Create Web Service"

## Step 5: Configure CORS

1. After backend deploys, go to your backend service settings
2. Update `FRONTEND_URL` to your frontend URL (e.g., `https://luxesocial-web.onrender.com`)
3. Redeploy the backend

## Step 6: Test Your App

1. Once both services are deployed (green status):
   - Frontend: `https://luxesocial-web.onrender.com`
   - Backend: `https://luxesocial-api.onrender.com`

2. Open the frontend URL in your browser
3. Register a new account and start using the app!

## Sharing With Friends

Share your frontend URL: **https://luxesocial-web.onrender.com**

## Troubleshooting

### Build Fails
- Check the build logs in Render dashboard
- Ensure all environment variables are set correctly

### Can't Connect to Database
- Wait a few minutes for MongoDB to fully provision
- Check the `MONGODB_URI` is correct

### Images Not Loading
- Ensure you're using WebP format
- Check that the uploads directory is working

## Costs
- MongoDB: **Free**
- Backend Web Service: **Free** (750 hours/month)
- Frontend Web Service: **Free** (750 hours/month)

Your app will sleep after 15 minutes of inactivity on the free tier, but will wake up when accessed. This is perfect for sharing with friends!
