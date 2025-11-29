# Quick Setup Guide

## Step-by-Step Setup Instructions

### 1. Backend Setup (Laravel)

```bash
cd backend

# Install dependencies
composer install

# Create .env file if it doesn't exist
cp .env.example .env

# Generate application key
php artisan key:generate

# Run migrations
php artisan migrate

# Link storage for file uploads
php artisan storage:link
```

**Important:** Configure your `.env` file with MySQL database settings:
```env
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=chat_app
DB_USERNAME=root
DB_PASSWORD=your_password

SOCKET_SERVER_URL=http://localhost:3001
QUEUE_CONNECTION=database
APP_URL=http://localhost:8000
```

**Before running migrations**, make sure:
1. MySQL server is running
2. You've created the database:
   ```sql
   CREATE DATABASE chat_app CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```
3. Update the database credentials in `.env` above

See `MYSQL_SETUP.md` for detailed MySQL setup instructions.

Start the backend server:
```bash
php artisan serve
```

In a **separate terminal**, start the queue worker:
```bash
cd backend
php artisan queue:work
```

### 2. Socket Server Setup

```bash
cd socket_server

# Install dependencies
npm install

# Start the server
npm start
# or for development with auto-reload
npm run dev
```

### 3. Client Setup (React)

```bash
cd client

# Install dependencies
npm install

# Create .env file
cp .env.example .env

# Start development server
npm run dev
```

The `.env` file should have:
```env
VITE_API_URL=http://localhost:8000/api
VITE_STORAGE_URL=http://localhost:8000/storage
VITE_SOCKET_URL=http://localhost:3001
```

## Running the Application

You need **4 terminals** running simultaneously:

1. **Backend API**: `php artisan serve` (port 8000)
2. **Queue Worker**: `php artisan queue:work`
3. **Socket Server**: `npm start` in socket_server (port 3001)
4. **React Client**: `npm run dev` in client (port 5173)

## Testing

1. Open http://localhost:5173 in your browser
2. Register a new user or login with existing credentials
3. The backend seeder creates a test user:
   - Email: test@example.com
   - Password: password (check the seeder)
4. Create a second user to chat with
5. Select a user from the sidebar and start chatting!

## Troubleshooting

### Storage Link Error
If file uploads don't work, make sure you ran:
```bash
php artisan storage:link
```

### Messages Not Appearing in Real-Time
- Make sure the queue worker is running (`php artisan queue:work`)
- Make sure the socket server is running
- Check browser console for WebSocket connection errors

### CORS Errors
- Verify `.env` files have correct URLs
- Check `backend/config/cors.php` and `backend/config/sanctum.php`

### Queue Jobs Not Processing
- Make sure `QUEUE_CONNECTION=database` in `.env`
- Run migrations to create jobs table
- Start queue worker with `php artisan queue:work`

## Creating Additional Users

Using Laravel Tinker:
```bash
php artisan tinker
```

```php
User::create([
    'name' => 'John Doe',
    'email' => 'john@example.com',
    'password' => Hash::make('password'),
]);
```

