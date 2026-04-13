# 💬 WhatsApp Clone — Full-Stack Real-Time Chat App

A production-ready WhatsApp-like chat application built with the MERN stack + Socket.io.

![Tech Stack](https://img.shields.io/badge/React-18-blue) ![Node](https://img.shields.io/badge/Node.js-18+-green) ![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-brightgreen) ![Socket.io](https://img.shields.io/badge/Socket.io-4.x-black)

---

## ✨ Features

- 🔐 **Authentication** — JWT + bcrypt (register, login, profile update)
- ⚡ **Real-time messaging** — Socket.io bidirectional events
- ✍️ **Typing indicators** — Live "is typing…" per conversation
- 🟢 **Online/offline status** — Real-time presence with last seen
- ✅ **Message status** — Sent → Delivered → Read (double tick system)
- 📷 **Media upload** — Images & files via Cloudinary
- 🗑️ **Delete messages** — Soft delete with "This message was deleted"
- 📋 **Chat list** — Sorted by latest, unread badge counts
- 👤 **User search** — Find users by username/email to start chats
- 📱 **Responsive** — Mobile-first with sidebar navigation

---

## 🧱 Tech Stack

| Layer      | Technology                          |
|------------|-------------------------------------|
| Frontend   | React 18 + Vite, Tailwind CSS       |
| HTTP Client| Axios                               |
| Real-time  | Socket.io-client                    |
| Backend    | Node.js + Express.js                |
| Database   | MongoDB (Mongoose) via Atlas        |
| Auth       | JWT + bcryptjs                      |
| Storage    | Cloudinary                          |
| Deployment | Vercel (FE) + Render (BE) + Atlas   |

---

## 📁 Project Structure

```
whatsapp-clone/
├── backend/
│   ├── config/
│   │   ├── db.js               # MongoDB Atlas connection
│   │   └── cloudinary.js       # Cloudinary + multer config
│   ├── controllers/
│   │   ├── authController.js   # register, login, profile
│   │   ├── userController.js   # search users
│   │   ├── conversationController.js
│   │   ├── messageController.js
│   │   └── uploadController.js # Cloudinary upload handlers
│   ├── middleware/
│   │   └── authMiddleware.js   # JWT protect middleware
│   ├── models/
│   │   ├── User.js
│   │   ├── Conversation.js
│   │   └── Message.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── userRoutes.js
│   │   ├── conversationRoutes.js
│   │   ├── messageRoutes.js
│   │   └── uploadRoutes.js
│   ├── socket/
│   │   └── socketManager.js    # All Socket.io events
│   ├── .env.example
│   ├── .gitignore
│   ├── package.json
│   └── server.js               # Entry point
│
└── frontend/
    ├── src/
    │   ├── components/
    │   │   ├── auth/
    │   │   │   ├── LoginPage.jsx
    │   │   │   └── RegisterPage.jsx
    │   │   ├── chat/
    │   │   │   ├── ChatPage.jsx      # Main layout
    │   │   │   ├── Sidebar.jsx       # Chat list + search
    │   │   │   ├── ChatWindow.jsx    # Messages area + header
    │   │   │   ├── MessageBubble.jsx # Individual message
    │   │   │   └── MessageInput.jsx  # Input + upload
    │   │   └── common/
    │   │       └── Avatar.jsx
    │   ├── context/
    │   │   ├── AuthContext.jsx       # Auth state
    │   │   └── ChatContext.jsx       # Chat/socket state
    │   ├── services/
    │   │   ├── api.js                # Axios instance
    │   │   └── socket.js             # Socket.io singleton
    │   ├── App.jsx
    │   ├── main.jsx
    │   └── index.css
    ├── .env.example
    ├── .gitignore
    ├── index.html
    ├── package.json
    ├── tailwind.config.js
    └── vite.config.js
```

---

## ⚙️ Local Setup

### Prerequisites
- Node.js v18+
- MongoDB Atlas account (free tier works)
- Cloudinary account (free tier works)

---

### 1. Clone the Repo

```bash
git clone https://github.com/YOUR_USERNAME/whatsapp-clone.git
cd whatsapp-clone
```

---

### 2. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
```

Edit `.env` with your values:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb+srv://<user>:<password>@cluster0.xxxxx.mongodb.net/whatsapp-clone
JWT_SECRET=your_super_secret_key_min_32_characters
JWT_EXPIRES_IN=7d
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
CLIENT_URL=http://localhost:5173
```

Start the backend:

```bash
npm run dev    # development (nodemon)
# or
npm start      # production
```

Backend runs at: `http://localhost:5000`

---

### 3. Frontend Setup

```bash
cd ../frontend
npm install
cp .env.example .env
```

Edit `.env`:

```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

Start the frontend:

```bash
npm run dev
```

Frontend runs at: `http://localhost:5173`

---

## 🔌 Socket.io Events

### Client → Server

| Event              | Payload                           | Description              |
|--------------------|-----------------------------------|--------------------------|
| `joinConversation` | `conversationId`                  | Join a chat room         |
| `leaveConversation`| `conversationId`                  | Leave a chat room        |
| `sendMessage`      | `{ conversationId, content, type}`| Send a text message      |
| `typing`           | `{ conversationId }`              | Start typing indicator   |
| `stopTyping`       | `{ conversationId }`              | Stop typing indicator    |
| `markRead`         | `{ conversationId }`              | Mark messages as read    |

### Server → Client

| Event            | Payload                              | Description                |
|------------------|--------------------------------------|----------------------------|
| `newMessage`     | `{ message, conversationId }`        | New message received       |
| `messageDelivered`| `{ messageId, conversationId }`     | Message delivered to user  |
| `messagesRead`   | `{ conversationId, readBy }`         | Messages marked read       |
| `typing`         | `{ conversationId, userId, username}`| Someone is typing          |
| `stopTyping`     | `{ conversationId, userId }`         | Someone stopped typing     |
| `userOnline`     | `{ userId }`                         | User came online           |
| `userOffline`    | `{ userId, lastSeen }`               | User went offline          |

---

## 🧪 Postman API Testing

### Base URL: `http://localhost:5000/api`

#### Auth

```
POST /auth/register
Body: { "username": "alice", "email": "alice@test.com", "password": "password123" }

POST /auth/login
Body: { "email": "alice@test.com", "password": "password123" }

GET /auth/me
Header: Authorization: Bearer <token>
```

#### Users

```
GET /users/search?q=alice
Header: Authorization: Bearer <token>

GET /users/:id
Header: Authorization: Bearer <token>
```

#### Conversations

```
POST /conversations
Header: Authorization: Bearer <token>
Body: { "participantId": "<userId>" }

GET /conversations
Header: Authorization: Bearer <token>
```

#### Messages

```
GET /messages/:conversationId?page=1&limit=50
Header: Authorization: Bearer <token>

POST /messages
Header: Authorization: Bearer <token>
Body: { "conversationId": "<id>", "content": "Hello!", "type": "text" }

PATCH /messages/read
Header: Authorization: Bearer <token>
Body: { "conversationId": "<id>" }
```

#### Upload

```
POST /upload/image
Header: Authorization: Bearer <token>
Body: form-data { image: <file>, conversationId: "<id>" }

POST /upload/avatar
Header: Authorization: Bearer <token>
Body: form-data { avatar: <file> }
```

---

## 🌍 Deployment

### 1. MongoDB Atlas Setup

1. Go to [cloud.mongodb.com](https://cloud.mongodb.com)
2. Create a free cluster
3. **Database Access** → Add user with password
4. **Network Access** → Add IP `0.0.0.0/0` (allow all)
5. **Connect** → Copy connection string
6. Replace `<password>` with your DB user password

---

### 2. Cloudinary Setup

1. Go to [cloudinary.com](https://cloudinary.com)
2. Sign up for free
3. Dashboard → Copy `Cloud Name`, `API Key`, `API Secret`

---

### 3. Deploy Backend on Render

1. Push backend code to GitHub
2. Go to [render.com](https://render.com) → New Web Service
3. Connect your GitHub repo → select `backend/` as root directory
4. Settings:
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Node Version:** 18
5. Add Environment Variables (all from `.env`):
   ```
   NODE_ENV=production
   MONGODB_URI=...
   JWT_SECRET=...
   CLOUDINARY_CLOUD_NAME=...
   CLOUDINARY_API_KEY=...
   CLOUDINARY_API_SECRET=...
   CLIENT_URL=https://your-app.vercel.app
   ```
6. Deploy → Copy the Render URL (e.g. `https://your-api.onrender.com`)

---

### 4. Deploy Frontend on Vercel

1. Push frontend code to GitHub
2. Go to [vercel.com](https://vercel.com) → New Project
3. Import your repo → set **Root Directory** to `frontend`
4. Add Environment Variables:
   ```
   VITE_API_URL=https://your-api.onrender.com/api
   VITE_SOCKET_URL=https://your-api.onrender.com
   ```
5. Deploy → Get your Vercel URL

6. **Update Render:** Go back to Render → Environment → update `CLIENT_URL` to your Vercel URL → Redeploy

---

## 🔗 GitHub Setup

### Create a new repository

```bash
# Create repo on github.com first, then:

# Initialize backend
cd backend
git init
git add .
git commit -m "feat: initial backend setup with Express, Socket.io, MongoDB"
git remote add origin https://github.com/YOUR_USERNAME/whatsapp-clone-backend.git
git push -u origin main

# Initialize frontend
cd ../frontend
git init
git add .
git commit -m "feat: initial frontend setup with React, Vite, Tailwind"
git remote add origin https://github.com/YOUR_USERNAME/whatsapp-clone-frontend.git
git push -u origin main
```

### Or as a monorepo

```bash
cd whatsapp-clone
git init
git add .
git commit -m "feat: initial full-stack WhatsApp clone setup"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/whatsapp-clone.git
git push -u origin main

# Create dev branch
git checkout -b dev
git push -u origin dev
```

### Recommended commit convention

```
feat: add typing indicators
fix: resolve socket reconnection issue
chore: update dependencies
refactor: extract Avatar component
docs: update README with deployment guide
```

---

## 🔒 Security Checklist

- [x] Passwords hashed with bcrypt (12 rounds)
- [x] JWT tokens expire in 7 days
- [x] Passwords never returned in API responses (`select: false`)
- [x] All routes protected with auth middleware
- [x] CORS restricted to frontend URL
- [x] File upload limits enforced (10MB images, 25MB files)
- [x] Socket.io auth middleware validates JWT on connection
- [x] Input validation on all endpoints

---

## 🐛 Common Issues

**MongoDB connection fails:**
- Check Atlas Network Access → IP whitelist
- Verify connection string format

**Socket not connecting:**
- Ensure `VITE_SOCKET_URL` points to backend
- Check CORS `CLIENT_URL` matches frontend URL exactly

**Images not uploading:**
- Verify Cloudinary credentials in `.env`
- Check file size limits

**Messages not appearing in real-time:**
- Check browser console for socket errors
- Verify token is passed in socket `auth` option

---

## 📄 License

MIT © 2024
