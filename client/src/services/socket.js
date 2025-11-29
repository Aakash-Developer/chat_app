import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:3001';

class SocketService {
  constructor() {
    this.socket = null;
    this.connected = false;
  }

  connect() {
    if (this.socket?.connected) {
      return this.socket;
    }

    this.socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      withCredentials: true,
    });

    this.socket.on('connect', () => {
      console.log('Connected to socket server');
      this.connected = true;
      // Emit connect event so App.jsx can notify online status
      if (this.onConnectCallback) {
        this.onConnectCallback();
      }
    });

    this.socket.on('disconnect', () => {
      console.log('Disconnected from socket server');
      this.connected = false;
    });

    this.socket.on('connect_error', (error) => {
      console.error('Socket connection error:', error);
    });

    return this.socket;
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.connected = false;
    }
  }

  joinRoom(room, userId) {
    if (this.socket) {
      this.socket.emit('join_room', { room, user_id: userId });
    }
  }

  sendMessage(room, message, senderId, receiverId) {
    if (this.socket) {
      this.socket.emit('send_message', {
        room,
        message,
        sender_id: senderId,
        receiver_id: receiverId,
      });
    }
  }

  onReceiveMessage(callback) {
    if (this.socket) {
      this.socket.on('receive_message', callback);
    }
  }

  offReceiveMessage(callback) {
    if (this.socket) {
      this.socket.off('receive_message', callback);
    }
  }

  onUserJoined(callback) {
    if (this.socket) {
      this.socket.on('user_joined', callback);
    }
  }

  offUserJoined(callback) {
    if (this.socket) {
      this.socket.off('user_joined', callback);
    }
  }

  notifyUserOnline(userId) {
    if (this.socket && this.socket.connected) {
      this.socket.emit('user_online', { user_id: userId });
    }
  }

  notifyUserActivity(userId) {
    if (this.socket && this.socket.connected) {
      this.socket.emit('user_activity', { user_id: userId });
    }
  }

  onUserStatusChange(callback) {
    if (this.socket) {
      this.socket.on('user_status_change', callback);
    }
  }

  offUserStatusChange(callback) {
    if (this.socket) {
      this.socket.off('user_status_change', callback);
    }
  }

  emitMessageDelivered(messageId, senderId) {
    if (this.socket) {
      this.socket.emit('message_delivered', {
        message_id: messageId,
        sender_id: senderId,
      });
    }
  }

  emitMessageRead(messageId, senderId) {
    if (this.socket) {
      this.socket.emit('message_read', {
        message_id: messageId,
        sender_id: senderId,
      });
    }
  }

  onMessageStatusUpdate(callback) {
    if (this.socket) {
      this.socket.on('message_status_update', callback);
    }
  }

  offMessageStatusUpdate(callback) {
    if (this.socket) {
      this.socket.off('message_status_update', callback);
    }
  }

  setOnConnectCallback(callback) {
    this.onConnectCallback = callback;
    // If already connected, call immediately
    if (this.connected && this.socket?.connected && callback) {
      callback();
    }
  }

  isConnected() {
    return this.connected && this.socket?.connected;
  }
}

export default new SocketService();

