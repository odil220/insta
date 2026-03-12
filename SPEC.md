# LuxeSocial - Premium Social Media Platform Specification

## 1. Project Overview

**Project Name:** LuxeSocial  
**Type:** Full-stack Social Media Web Application  
**Core Functionality:** Instagram-like social platform with premium "old money" aesthetic  
**Target Users:** Discerning individuals seeking a refined social networking experience

## 2. Technology Stack

### Backend
- **Runtime:** Node.js 18+
- **Framework:** Express.js
- **Database:** MongoDB with Mongoose ODM
- **Real-time:** Socket.io for WebSockets
- **Authentication:** JWT with bcrypt password hashing
- **Image Processing:** Sharp for EXIF extraction and image optimization
- **Encryption:** crypto-js for message encryption

### Frontend
- **Framework:** React 18 with Next.js 14 (App Router)
- **Styling:** CSS Modules with CSS Variables
- **Animations:** Framer Motion
- **State Management:** React Context + useReducer
- **HTTP Client:** Axios

### DevOps
- **Containerization:** Docker
- **CI/CD:** GitHub Actions
- **Hosting:** Render.com (free tier)

## 3. Database Schema

### User Collection
```javascript
{
  _id: ObjectId,
  username: { type: String, unique: true, index: true },
  email: { type: String, unique: true, index: true },
  password: { type: String, bcrypt: true },
  displayName: String,
  bio: { type: String, maxLength: 500 },
  profilePicture: { type: String, default: null },
  coverPhoto: { type: String, default: null },
  followers: [{ type: ObjectId, ref: 'User' }],
  following: [{ type: ObjectId, ref: 'User' }],
  isPrivate: { type: Boolean, default: false },
  lastSeen: Date,
  createdAt: Date,
  updatedAt: Date
}
```

### Post Collection
```javascript
{
  _id: ObjectId,
  user: { type: ObjectId, ref: 'User', index: true },
  imageUrl: String,
  thumbnailUrl: String,
  caption: { type: String, maxLength: 2200 },
  likes: [{ type: ObjectId, ref: 'User' }],
  comments: [{ type: ObjectId, ref: 'Comment' }],
  exifData: {
    camera: String,
    lens: String,
    aperture: String,
    shutterSpeed: String,
    iso: Number,
    location: { type: { type: String }, coordinates: [Number] },
    takenAt: Date
  },
  createdAt: { type: Date, index: true },
  updatedAt: Date
}
```

### Comment Collection
```javascript
{
  _id: ObjectId,
  post: { type: ObjectId, ref: 'Post', index: true },
  user: { type: ObjectId, ref: 'User' },
  text: { type: String, maxLength: 1000 },
  likes: [{ type: ObjectId, ref: 'User' }],
  createdAt: { type: Date, index: true }
}
```

### Message Collection
```javascript
{
  _id: ObjectId,
  conversation: { type: ObjectId, ref: 'Conversation', index: true },
  sender: { type: ObjectId, ref: 'User' },
  content: { type: String }, // Encrypted
  iv: String,
  readBy: [{ type: ObjectId, ref: 'User' }],
  createdAt: { type: Date, index: true }
}
```

### Conversation Collection
```javascript
{
  _id: ObjectId,
  participants: [{ type: ObjectId, ref: 'User' }],
  lastMessage: { type: ObjectId, ref: 'Message' },
  unreadCount: { type: Map },
  createdAt: Date,
  updatedAt: { type: Date, index: true }
}
```

### Notification Collection
```javascript
{
  _id: ObjectId,
  recipient: { type: ObjectId, ref: 'User', index: true },
  sender: { type: ObjectId, ref: 'User' },
  type: { type: String, enum: ['like', 'comment', 'follow', 'message'] },
  reference: { type: ObjectId },
  read: { type: Boolean, default: false },
  createdAt: { type: Date, index: true }
}
```

### Indexes
- User: username, email
- Post: user, createdAt
- Comment: post, createdAt
- Message: conversation, createdAt
- Notification: recipient, createdAt, read
- Compound: Post (user + createdAt), Notification (recipient + read + createdAt)

## 4. API Endpoints

### Authentication
- POST /api/auth/register - User registration
- POST /api/auth/login - User login
- POST /api/auth/refresh - Refresh access token
- POST /api/auth/logout - Logout (invalidate refresh token)
- GET /api/auth/me - Get current user

### Users
- GET /api/users/:username - Get user profile
- PUT /api/users/profile - Update own profile
- PUT /api/users/profile-picture - Upload profile picture
- PUT /api/users/cover-photo - Upload cover photo
- GET /api/users/search - Search users (fuzzy matching)
- POST /api/users/:userId/follow - Follow user
- DELETE /api/users/:userId/follow - Unfollow user
- GET /api/users/:userId/followers - Get followers
- GET /api/users/:userId/following - Get following

### Posts
- GET /api/posts/feed - Get home feed (paginated)
- POST /api/posts - Create post with image
- GET /api/posts/:postId - Get single post
- DELETE /api/posts/:postId - Delete post
- POST /api/posts/:postId/like - Like post
- DELETE /api/posts/:postId/like - Unlike post
- POST /api/posts/:postId/comments - Add comment
- DELETE /api/posts/:postId/comments/:commentId - Delete comment

### Messages
- GET /api/messages/conversations - Get all conversations
- GET /api/messages/conversations/:conversationId - Get conversation messages
- POST /api/messages - Send message
- PUT /api/messages/conversations/:conversationId/read - Mark as read

### Notifications
- GET /api/notifications - Get notifications
- PUT /api/notifications/:notificationId/read - Mark as read
- PUT /api/notifications/read-all - Mark all as read
- GET /api/notifications/unread-count - Get unread count

## 5. Design System

### Color Palette
```css
:root {
  /* Primary - Deep Charcoal */
  --color-primary: #1a1a1a;
  --color-primary-light: #2d2d2d;
  --color-primary-dark: #0f0f0f;
  
  /* Secondary - Espresso */
  --color-secondary: #2c2418;
  --color-secondary-light: #3d3224;
  --color-secondary-dark: #1e1810;
  
  /* Accent - Gold */
  --color-gold: #c9a962;
  --color-gold-light: #d4bc7d;
  --color-gold-dark: #b8954a;
  
  /* Accent - Cream */
  --color-cream: #f5f0e6;
  --color-cream-light: #faf8f2;
  --color-cream-dark: #e8e0d0;
  
  /* Neutrals */
  --color-white: #ffffff;
  --color-gray-100: #f7f7f7;
  --color-gray-200: #e5e5e5;
  --color-gray-300: #c4c4c4;
  --color-gray-400: #8c8c8c;
  --color-gray-500: #5c5c5c;
  --color-gray-600: #404040;
  --color-gray-700: #262626;
  --color-gray-800: #1a1a1a;
  --color-gray-900: #0d0d0d;
  
  /* Semantic */
  --color-error: #dc3545;
  --color-success: #28a745;
  --color-warning: #ffc107;
  --color-info: #17a2b8;
}
```

### Typography
```css
:root {
  /* Font Family */
  --font-primary: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
  --font-display: 'Playfair Display', Georgia, serif;
  
  /* Font Sizes */
  --text-xs: 0.75rem;      /* 12px */
  --text-sm: 0.875rem;     /* 14px */
  --text-base: 1rem;       /* 16px */
  --text-lg: 1.125rem;    /* 18px */
  --text-xl: 1.25rem;     /* 20px */
  --text-2xl: 1.5rem;     /* 24px */
  --text-3xl: 1.875rem;   /* 30px */
  --text-4xl: 2.25rem;    /* 36px */
  
  /* Font Weights */
  --font-light: 300;
  --font-normal: 400;
  --font-medium: 500;
  --font-semibold: 600;
  --font-bold: 700;
  
  /* Line Heights */
  --leading-tight: 1.25;
  --leading-normal: 1.5;
  --leading-relaxed: 1.625;
  
  /* Letter Spacing */
  --tracking-tight: -0.025em;
  --tracking-normal: 0;
  --tracking-wide: 0.025em;
  --tracking-wider: 0.05em;
}
```

### Spacing
```css
:root {
  --space-0: 0;
  --space-1: 0.25rem;   /* 4px */
  --space-2: 0.5rem;   /* 8px */
  --space-3: 0.75rem;  /* 12px */
  --space-4: 1rem;     /* 16px */
  --space-5: 1.25rem;  /* 20px */
  --space-6: 1.5rem;   /* 24px */
  --space-8: 2rem;     /* 32px */
  --space-10: 2.5rem;  /* 40px */
  --space-12: 3rem;    /* 48px */
  --space-16: 4rem;    /* 64px */
  --space-20: 5rem;    /* 80px */
}
```

### Border Radius
```css
:root {
  --radius-none: 0;
  --radius-sm: 0.25rem;   /* 4px */
  --radius-md: 0.5rem;     /* 8px */
  --radius-lg: 0.75rem;   /* 12px */
  --radius-xl: 1rem;      /* 16px */
  --radius-2xl: 1.5rem;   /* 24px */
  --radius-full: 9999px;
}
```

### Shadows
```css
:root {
  --shadow-sm: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
  --shadow-md: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
  --shadow-lg: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05);
  --shadow-xl: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
  --shadow-gold: 0 0 20px rgba(201, 169, 98, 0.15);
}
```

### Components

#### Buttons
- **Ghost Button:** Transparent background, gold border, gold text
- **Solid Button:** Gold background, dark text
- **Icon Button:** Circular, 44px minimum touch target
- States: default, hover (scale 1.02, brightness), active (scale 0.98), disabled (opacity 0.5)

#### Cards
- Background: --color-primary-light
- Border: 1px solid rgba(201, 169, 98, 0.1)
- Border-radius: --radius-lg
- Padding: --space-6
- Shadow: --shadow-lg

#### Inputs
- Background: --color-primary-dark
- Border: 1px solid --color-gray-600
- Border-radius: --radius-md
- Padding: --space-3 --space-4
- Focus: gold border, gold shadow glow

#### Navigation
- Fixed top, blur backdrop
- Logo left, actions right
- Mobile: hamburger menu with slide-in drawer

## 6. Animations (Framer Motion)

### Page Transitions
```javascript
{
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -20 },
  transition: { duration: 0.3, ease: "easeOut" }
}
```

### Feed Stagger
- Container: staggerChildren: 0.1
- Items: fadeIn + slideUp from y: 20

### Button Interactions
- Hover: scale: 1.02, transition: { duration: 0.15 }
- Tap: scale: 0.98

### Modal
- Backdrop: opacity animation with blur
- Content: scale from 0.95 + fade

### Heart Animation (Double-tap like)
- Scale: 0 -> 1.3 -> 1
- Duration: 0.4s
- With particle burst effect

### Typing Indicator
- Three dots with staggered bounce animation
- Infinite loop

## 7. Security Measures

### Authentication
- Passwords: bcrypt with 12 rounds
- JWT: Access token (15min), Refresh token (7 days)
- Refresh token rotation on each use
- httpOnly, secure, sameSite cookies

### Input Validation
- express-validator for all inputs
- Sanitize: no HTML/scripts
- Username: alphanumeric + underscore, 3-20 chars
- Email: valid format
- Password: min 8 chars, mixed case + number

### SQL Injection Prevention
- Mongoose parameterized queries
- No raw SQL queries

### XSS Prevention
- helmet.js for headers
- DOMPurify on frontend
- Escape on backend

### CSRF
- csurf middleware
- Token in cookies

### CORS
- whitelist configured origins
- credentials: true

## 8. Responsive Breakpoints

```css
/* Mobile First */
--breakpoint-sm: 640px;   /* Large phones */
--breakpoint-md: 768px;   /* Tablets */
--breakpoint-lg: 1024px;  /* Small laptops */
--breakpoint-xl: 1280px;  /* Desktops */
--breakpoint-2xl: 1536px; /* Large screens */
```

### Navigation
- Desktop (≥1024px): Full horizontal nav
- Tablet (768-1023px): Icons + labels
- Mobile (<768px): Hamburger menu

### Grid
- Feed: Single column mobile, 2-col tablet, 3-col desktop
- Comments: Full width
- Messages: List + detail pane on tablet+

## 9. File Structure

```
luxesocial/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   ├── db.js
│   │   │   └── env.js
│   │   ├── models/
│   │   │   ├── User.js
│   │   │   ├── Post.js
│   │   │   ├── Comment.js
│   │   │   ├── Message.js
│   │   │   ├── Conversation.js
│   │   │   └── Notification.js
│   │   ├── routes/
│   │   │   ├── auth.js
│   │   │   ├── users.js
│   │   │   ├── posts.js
│   │   │   ├── messages.js
│   │   │   └── notifications.js
│   │   ├── controllers/
│   │   │   ├── authController.js
│   │   │   ├── userController.js
│   │   │   ├── postController.js
│   │   │   ├── messageController.js
│   │   │   └── notificationController.js
│   │   ├── middleware/
│   │   │   ├── auth.js
│   │   │   ├── upload.js
│   │   │   └── validation.js
│   │   ├── services/
│   │   │   ├── imageService.js
│   │   │   ├── notificationService.js
│   │   │   └── encryptionService.js
│   │   ├── utils/
│   │   │   ├── ApiError.js
│   │   │   └── validators.js
│   │   └── socket/
│   │       └── index.js
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── layout.js
│   │   │   ├── page.js
│   │   │   ├── globals.css
│   │   │   ├── (auth)/
│   │   │   │   ├── login/page.js
│   │   │   │   └── register/page.js
│   │   │   ├── (main)/
│   │   │   │   ├── feed/page.js
│   │   │   │   ├── profile/[username]/page.js
│   │   │   │   ├── messages/page.js
│   │   │   │   ├── notifications/page.js
│   │   │   │   └── search/page.js
│   │   │   └── api/
│   │   │       └── auth/[...nextauth]/route.js
│   │   ├── components/
│   │   │   ├── ui/
│   │   │   ├── layout/
│   │   │   ├── feed/
│   │   │   ├── profile/
│   │   │   └── messages/
│   │   ├── contexts/
│   │   │   ├── AuthContext.js
│   │   │   └── SocketContext.js
│   │   ├── hooks/
│   │   ├── lib/
│   │   │   ├── api.js
│   │   │   └── utils.js
│   │   └── styles/
│   │       └── variables.css
│   ├── package.json
│   └── next.config.js
├── docker-compose.yml
├── Dockerfile.backend
├── Dockerfile.frontend
├── .github/
│   └── workflows/
│       └── deploy.yml
└── SPEC.md
```

## 10. Acceptance Criteria

### Authentication
- [ ] Users can register with email, username, password
- [ ] Passwords are securely hashed with bcrypt
- [ ] Users can login and receive JWT tokens
- [ ] Tokens are refreshable
- [ ] Logout invalidates refresh token

### Profiles
- [ ] Users can view and edit their profile
- [ ] Profile pictures can be uploaded
- [ ] Bio can be customized (max 500 chars)
- [ ] Users can follow/unfollow others

### Posts
- [ ] Users can upload photos with captions
- [ ] EXIF data is extracted and stored
- [ ] Images are resized to multiple dimensions
- [ ] Home feed shows posts from followed users
- [ ] Infinite scroll pagination works
- [ ] Users can like/unlike posts
- [ ] Users can comment on posts

### Real-time
- [ ] Likes update in real-time via WebSocket
- [ ] Comments appear in real-time
- [ ] Notifications are pushed in real-time
- [ ] Messages appear in real-time

### Messages
- [ ] Users can send direct messages
- [ ] Messages are encrypted
- [ ] Read receipts work
- [ ] Typing indicators show

### Notifications
- [ ] Notifications for likes, comments, follows, messages
- [ ] Unread count badge
- [ ] Mark as read functionality

### UI/UX
- [ ] "Old money" aesthetic throughout
- [ ] Gold and cream accents on dark backgrounds
- [ ] Smooth animations with Framer Motion
- [ ] Responsive on mobile, tablet, desktop
- [ ] Touch-friendly 44px minimum tap targets

### Security
- [ ] No SQL injection vulnerabilities
- [ ] XSS prevention in place
- [ ] CSRF protection enabled
- [ ] Secure cookie configuration
- [ ] HTTPS enforcement

### Performance
- [ ] Images optimized and converted to WebP
- [ ] Thumbnails generated
- [ ] Database indexes for query optimization
- [ ] Cursor-based pagination
