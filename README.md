# Version Manager (MongoDB Version)

A minimalist app version tracker with MongoDB backend.

## Project Structure

```
version-manager-mongo/
├── public/
│   ├── index.html
│   ├── styles.css
│   └── app.js
├── server/
│   └── index.js        # Express + MongoDB server
├── .env.example
├── package.json
└── README.md
```

---

## Setup Instructions

### Step 1: Install Node.js

Download from [nodejs.org](https://nodejs.org) if not installed.

### Step 2: Create MongoDB Database

**Option A: MongoDB Atlas (Cloud - Recommended)**

1. Go to [mongodb.com/atlas](https://www.mongodb.com/atlas)
2. Sign up / Login
3. Click **"Build a Database"**
4. Choose **FREE** tier → Click **Create**
5. Create username & password (save these!)
6. Click **"Add My Current IP Address"**
7. Click **"Finish and Close"**
8. Click **"Connect"** → **"Drivers"**
9. Copy the connection string:
   ```
   mongodb+srv://username:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
   ```
10. Replace `<password>` with your actual password

**Option B: Local MongoDB**

1. Install MongoDB: [mongodb.com/try/download/community](https://www.mongodb.com/try/download/community)
2. Start MongoDB service
3. Use connection string: `mongodb://localhost:27017/version-manager`

### Step 3: Configure Environment

1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```

2. Edit `.env` and paste your MongoDB connection string:
   ```
   MONGODB_URI=mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/version-manager
   PORT=3000
   ```

### Step 4: Install & Run

```bash
# Install dependencies
npm install

# Start server
npm start
```

Open [http://localhost:3000](http://localhost:3000)

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Check server status |
| GET | `/api/releases` | Get all releases |
| GET | `/api/releases/:id` | Get single release |
| POST | `/api/releases` | Create/update release |
| PUT | `/api/releases/:id` | Update release |
| DELETE | `/api/releases/:id` | Delete release |

---

## Deployment

### Deploy to Render.com (Free)

1. Push code to GitHub
2. Go to [render.com](https://render.com)
3. New → Web Service
4. Connect your repo
5. Settings:
   - Build Command: `npm install`
   - Start Command: `npm start`
6. Add Environment Variable:
   - `MONGODB_URI` = your MongoDB Atlas connection string
7. Click Deploy

### Deploy to Railway.app

1. Push code to GitHub
2. Go to [railway.app](https://railway.app)
3. New Project → Deploy from GitHub
4. Add MongoDB Atlas connection string in Variables

---

## Tech Stack

- **Frontend:** HTML, CSS, Vanilla JavaScript
- **Backend:** Node.js, Express
- **Database:** MongoDB

---

## Troubleshooting

**"Failed to connect to server"**
- Make sure server is running (`npm start`)
- Check terminal for errors

**"Database not connected"**
- Check `.env` file has correct MongoDB URI
- Verify MongoDB Atlas IP whitelist includes your IP
- Check username/password are correct

**MongoDB Atlas IP Issue**
- Go to Atlas → Network Access → Add IP Address → "Allow Access from Anywhere" (for testing)
