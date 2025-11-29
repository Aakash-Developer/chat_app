# Socket Server

Real-time WebSocket server using Node.js, Express, and Socket.io for the chat application.

## Installation

```bash
npm install
```

## Running

```bash
# Development (with auto-reload)
npm run dev

# Production
npm start
# or
node index.js
```

## Endpoints

- `POST /message` - Receives messages from Laravel backend and broadcasts them
- `GET /health` - Health check endpoint

## Socket Events

### Client → Server
- `join_room` - Join a room (chat or thread)
- `send_message` - Send a message to a room

### Server → Client
- `receive_message` - Receive a new message
- `user_joined` - Notify when a user joins a room

## Configuration

Set the `PORT` environment variable to change the server port (default: 3001).

