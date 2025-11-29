# Real-Time Chat Application

A complete real-time chat system with Laravel backend, Node.js Socket.io server, and React frontend.

## Project Structure

```
chat_app/
├── backend/          # Laravel API server
├── client/           # React + Vite frontend
└── socket_server/    # Node.js + Socket.io server
```

## Features

- ✅ Real-time messaging with Socket.io
- ✅ File upload and sharing
- ✅ User authentication with Laravel Sanctum
- ✅ Thread-based conversations (optional)
- ✅ CRM webhook integration
- ✅ Queue-based message broadcasting

## Prerequisites

- PHP >= 8.2
- Composer
- Node.js >= 18
- npm or yarn
- MySQL (or PostgreSQL/SQLite)

## Quick Start

### 1. Backend Setup (Laravel)

```bash
cd backend

# Install dependencies
composer install

# Copy environment file
cp .env.example .env

# Generate application key
php artisan key:generate

# Run migrations
php artisan migrate

# Link storage
php artisan storage:link

# Start the server
php artisan serve
```

The backend will run on `http://localhost:8000`

**Important:** Make sure to set up your `.env` file with MySQL database configuration:
```env
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=chat_app
DB_USERNAME=root
DB_PASSWORD=your_password

SOCKET_SERVER_URL=http://localhost:3001
QUEUE_CONNECTION=database
```

Before running migrations, create the MySQL database:
```sql
CREATE DATABASE chat_app;
```

### 2. Start Queue Worker

In a separate terminal:
```bash
cd backend
php artisan queue:work
```

This is required to process messages and send them to the socket server.

### 3. Socket Server Setup

```bash
cd socket_server

# Install dependencies
npm install

# Start the server
npm start
# or for development with auto-reload
npm run dev
```

The socket server will run on `http://localhost:3001`

### 4. Client Setup (React)

```bash
cd client

# Install dependencies
npm install

# Copy environment file
cp .env.example .env

# Start development server
npm run dev
```

The client will run on `http://localhost:5173`

## Configuration

### Backend (.env)

```env
APP_URL=http://localhost:8000
SOCKET_SERVER_URL=http://localhost:3001
QUEUE_CONNECTION=database
SANCTUM_STATEFUL_DOMAINS=localhost:5173,localhost:3000
```

### Client (.env)

```env
VITE_API_URL=http://localhost:8000/api
VITE_STORAGE_URL=http://localhost:8000/storage
VITE_SOCKET_URL=http://localhost:3001
```

## API Endpoints

### Authentication
- `POST /api/register` - Register new user
- `POST /api/login` - Login
- `POST /api/logout` - Logout (requires auth)
- `GET /api/me` - Get current user (requires auth)

### Messages
- `GET /api/messages` - Get messages (requires auth)
- `POST /api/messages` - Send message (requires auth)
- `GET /api/messages/{id}` - Get specific message (requires auth)

### Files
- `POST /api/upload` - Upload file with message (requires auth)
- `GET /api/download/{attachment}` - Download attachment (requires auth)

### Users
- `GET /api/users` - Get list of users (requires auth)

### Webhooks
- `POST /api/webhook/crm` - CRM webhook endpoint

## Socket Events

### Client → Server
- `join_room` - Join a chat room or thread
- `send_message` - Send a message via socket

### Server → Client
- `receive_message` - Receive new message
- `user_joined` - User joined the room

## Development

### Running All Servers

You need to run three servers simultaneously:

1. **Backend**: `php artisan serve` (port 8000)
2. **Queue Worker**: `php artisan queue:work`
3. **Socket Server**: `npm start` in socket_server (port 3001)
4. **Client**: `npm run dev` in client (port 5173)

### Database Seeding

The backend includes a default user seeder. You can create additional users:

```bash
php artisan tinker
User::factory()->create(['email' => 'user2@example.com'])
```

## Testing

1. Register two users or use the seeded test user
2. Login with one user in the React app
3. Select the other user from the sidebar
4. Start sending messages!

## Production Deployment

1. Set up MySQL database and create the database
2. Configure environment variables in `.env` (including MySQL credentials)
3. Run migrations and seeders
4. Set up supervisor or similar for queue workers
5. Configure proper CORS and Sanctum domains
6. Use a process manager like PM2 for socket server
7. Build React app: `npm run build` in client folder

## License

MIT

