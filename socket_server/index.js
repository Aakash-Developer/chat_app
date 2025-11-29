const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
const server = http.createServer(app);

// Configure CORS for Socket.io
const io = new Server(server, {
    cors: {
        origin: ['http://localhost:3000', 'http://localhost:5173', 'http://127.0.0.1:3000', 'http://127.0.0.1:5173'],
        methods: ['GET', 'POST'],
        credentials: true,
    },
});

// Middleware
app.use(cors());
app.use(express.json());

// Store active rooms and users
const activeRooms = new Map();
const userSockets = new Map(); // Map of user_id -> socket_id
const onlineUsers = new Set(); // Set of online user IDs
const userLastActive = new Map(); // Map of user_id -> last active timestamp

// Socket.io connection handling
io.on('connection', (socket) => {
    console.log(`User connected: ${socket.id}`);

    // Handle user coming online
    socket.on('user_online', (data) => {
        const { user_id } = data;
        if (user_id) {
            const wasOffline = !onlineUsers.has(user_id);
            onlineUsers.add(user_id);
            userSockets.set(user_id, socket.id);
            const now = new Date().toISOString();

            // Always update last active when user comes online
            const previousLastActive = userLastActive.get(user_id);
            userLastActive.set(user_id, now);

            // Broadcast user online status to all connected clients
            io.emit('user_status_change', {
                user_id: user_id,
                status: 'online',
                last_active: now,
                previous_last_active: previousLastActive || now,
            });

            console.log(`User ${user_id} is now online${wasOffline ? ' (was offline)' : ''}`);
        }
    });

    // Handle user typing/activity
    socket.on('user_activity', (data) => {
        const { user_id } = data;
        if (user_id && onlineUsers.has(user_id)) {
            userLastActive.set(user_id, new Date().toISOString());
            // Optionally broadcast activity update
        }
    });

    // Handle joining a room
    socket.on('join_room', (data) => {
        const { room, user_id } = data;

        if (room) {
            socket.join(room);

            // Track room membership
            if (!activeRooms.has(room)) {
                activeRooms.set(room, new Set());
            }
            activeRooms.get(room).add(socket.id);

            // Track user socket mapping and mark as online
            if (user_id) {
                userSockets.set(user_id, socket.id);
                const wasOffline = !onlineUsers.has(user_id);
                if (wasOffline) {
                    const now = new Date().toISOString();
                    onlineUsers.add(user_id);
                    const previousLastActive = userLastActive.get(user_id);
                    userLastActive.set(user_id, now);
                    // Broadcast user online status when joining room
                    io.emit('user_status_change', {
                        user_id: user_id,
                        status: 'online',
                        last_active: now,
                        previous_last_active: previousLastActive || now,
                    });
                }
            }

            console.log(`Socket ${socket.id} joined room: ${room}`);

            // Notify others in the room
            socket.to(room).emit('user_joined', {
                socket_id: socket.id,
                user_id: user_id,
                room: room,
            });
        }
    });

    // Handle sending a message
    socket.on('send_message', (data) => {
        const { room, message, sender_id, receiver_id } = data;

        console.log(`Message received in room ${room}:`, message);

        // Broadcast to room
        if (room) {
            io.to(room).emit('receive_message', {
                ...message,
                room: room,
            });
        }

        // Also send to specific receiver if provided
        if (receiver_id && userSockets.has(receiver_id)) {
            const receiverSocketId = userSockets.get(receiver_id);
            io.to(receiverSocketId).emit('receive_message', {
                ...message,
                room: room,
            });
        }
    });

    // Handle message delivered confirmation
    socket.on('message_delivered', (data) => {
        const { message_id, sender_id } = data;

        // Notify the sender that message was delivered
        if (sender_id && userSockets.has(sender_id)) {
            const senderSocketId = userSockets.get(sender_id);
            io.to(senderSocketId).emit('message_status_update', {
                message_id: message_id,
                status: 'delivered',
                delivered_at: new Date().toISOString(),
            });
        }
    });

    // Handle message read confirmation
    socket.on('message_read', (data) => {
        const { message_id, sender_id } = data;

        // Notify the sender that message was read
        if (sender_id && userSockets.has(sender_id)) {
            const senderSocketId = userSockets.get(sender_id);
            io.to(senderSocketId).emit('message_status_update', {
                message_id: message_id,
                status: 'read',
                read_at: new Date().toISOString(),
            });
        }
    });

    // Handle POST /message route - receives messages from Laravel
    // This will be handled by the Express route below

    // Handle disconnect
    socket.on('disconnect', () => {
        console.log(`User disconnected: ${socket.id}`);

        // Find user ID for this socket
        let disconnectedUserId = null;
        for (const [userId, socketId] of userSockets.entries()) {
            if (socketId === socket.id) {
                disconnectedUserId = userId;
                break;
            }
        }

        // Remove from room tracking
        activeRooms.forEach((members, room) => {
            if (members.has(socket.id)) {
                members.delete(socket.id);
                if (members.size === 0) {
                    activeRooms.delete(room);
                }
            }
        });

        // Remove user socket mapping
        if (disconnectedUserId) {
            userSockets.delete(disconnectedUserId);
            const wasOnline = onlineUsers.has(disconnectedUserId);
            onlineUsers.delete(disconnectedUserId);

            // Store last active time before marking offline
            const lastActiveTime = userLastActive.get(disconnectedUserId) || new Date().toISOString();
            // Keep last active time even when offline
            userLastActive.set(disconnectedUserId, lastActiveTime);

            // Broadcast user offline status
            if (wasOnline) {
                io.emit('user_status_change', {
                    user_id: disconnectedUserId,
                    status: 'offline',
                    last_active: lastActiveTime,
                });

                console.log(`User ${disconnectedUserId} is now offline (last active: ${lastActiveTime})`);
            }
        }
    });
});

// POST /message route - receives messages from Laravel
app.post('/message', (req, res) => {
    try {
        const messageData = req.body;

        console.log('Received message from Laravel:', messageData);

        // Determine room based on sender/receiver or thread_id
        let room = null;

        if (messageData.thread_id) {
            room = `thread_${messageData.thread_id}`;
        } else if (messageData.sender_id && messageData.receiver_id) {
            // Create a consistent room name for two users
            const roomIds = [messageData.sender_id, messageData.receiver_id].sort((a, b) => a - b);
            room = `chat_${roomIds[0]}_${roomIds[1]}`;
        }

        if (room) {
            // Emit to the room
            io.to(room).emit('receive_message', messageData);

            // Also emit to specific users if they're connected
            if (messageData.sender_id && userSockets.has(messageData.sender_id)) {
                io.to(userSockets.get(messageData.sender_id)).emit('receive_message', messageData);
            }

            if (messageData.receiver_id && userSockets.has(messageData.receiver_id)) {
                io.to(userSockets.get(messageData.receiver_id)).emit('receive_message', messageData);
            }

            res.json({ success: true, message: 'Message broadcasted', room: room });
        } else {
            res.status(400).json({ success: false, message: 'Unable to determine room' });
        }
    } catch (error) {
        console.error('Error handling message:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// GET endpoint to get online users and their status
app.get('/users/online', (req, res) => {
    // Return all online users
    const onlineUsersList = Array.from(onlineUsers).map(userId => ({
        user_id: parseInt(userId),
        status: 'online',
        last_active: userLastActive.get(userId) || new Date().toISOString(),
    }));

    // Also include offline users with their last_active times
    const allTrackedUsers = Array.from(userLastActive.keys()).filter(userId => !onlineUsers.has(userId));
    const offlineUsersList = allTrackedUsers.map(userId => ({
        user_id: parseInt(userId),
        status: 'offline',
        last_active: userLastActive.get(userId),
    }));

    res.json({
        success: true,
        users: [...onlineUsersList, ...offlineUsersList],
        online_count: onlineUsersList.length,
        offline_count: offlineUsersList.length,
    });
});

// GET endpoint to get user status
app.get('/users/:userId/status', (req, res) => {
    const userId = parseInt(req.params.userId);
    const isOnline = onlineUsers.has(userId);
    const lastActive = userLastActive.get(userId);

    res.json({
        success: true,
        user_id: userId,
        status: isOnline ? 'online' : 'offline',
        last_active: lastActive || null,
    });
});

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

const PORT = process.env.PORT || 3001;

server.listen(PORT, () => {
    console.log(`Socket server running on port ${PORT}`);
    console.log(`Health check: http://localhost:${PORT}/health`);
});

