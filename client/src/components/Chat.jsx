import { useState, useEffect, useRef } from 'react';
import { messageService } from '../services/api';
import socketService from '../services/socket';
import MessageList from './MessageList';
import MessageInput from './MessageInput';
import ChatHeader from './ChatHeader';

function Chat({ user, receiver, receiverId, threadId, onNewMessageFromOther }) {
  // Use receiver object if provided, otherwise use receiverId
  const actualReceiverId = receiver?.id || receiverId;
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [room, setRoom] = useState(null);
  const messagesEndRef = useRef(null);
  const markedAsReadRef = useRef(new Set());

  useEffect(() => {
    // Connect to socket
    socketService.connect();

    // Determine room name
    let roomName = null;
    if (threadId) {
      roomName = `thread_${threadId}`;
    } else if (actualReceiverId) {
      const roomIds = [user.id, actualReceiverId].sort((a, b) => a - b);
      roomName = `chat_${roomIds[0]}_${roomIds[1]}`;
    }

    setRoom(roomName);

    // Join room if available
    if (roomName && socketService.isConnected()) {
      socketService.joinRoom(roomName, user.id);
    }

    // Listen for new messages
    const handleReceiveMessage = async (message) => {
      // Always mark as delivered if we're the receiver (regardless of which conversation)
      if (message.receiver_id === user.id && !message.delivered_at) {
        messageService.markDelivered(message.id).catch(console.error);
        socketService.emitMessageDelivered(message.id, message.sender_id);
      }

      // Filter: Only process messages that belong to the current conversation
      let belongsToCurrentConversation = false;

      if (threadId) {
        // For thread-based conversations
        belongsToCurrentConversation = message.thread_id === threadId;
      } else if (actualReceiverId) {
        // For direct conversations - check if message is part of this conversation
        const isFromCurrentReceiver = message.sender_id === actualReceiverId && message.receiver_id === user.id;
        const isToCurrentReceiver = message.sender_id === user.id && message.receiver_id === actualReceiverId;
        belongsToCurrentConversation = isFromCurrentReceiver || isToCurrentReceiver;
      }

      // If message doesn't belong to current conversation, trigger notification and exit
      if (!belongsToCurrentConversation) {
        // Message is from another conversation - trigger notification
        if (message.receiver_id === user.id && onNewMessageFromOther) {
          onNewMessageFromOther({
            message,
            senderName: message.sender?.name || 'Unknown',
            content: message.content || 'Sent an attachment',
            senderId: message.sender_id,
          });
        }
        // Don't add it to current chat
        return;
      }

      // Message belongs to current conversation - add it to the chat
      setMessages((prev) => {
        // Check if message already exists
        const exists = prev.some((m) => m.id === message.id);
        if (exists) {
          // Update existing message (in case status changed)
          return prev.map((m) => (m.id === message.id ? { ...m, ...message } : m));
        }

        // Add new message and sort by created_at
        const newMessages = [...prev, message];
        return newMessages.sort((a, b) => {
          const dateA = new Date(a.created_at || 0);
          const dateB = new Date(b.created_at || 0);
          return dateA - dateB;
        });
      });
    };

    // Listen for message status updates (delivered/read)
    const handleStatusUpdate = (update) => {
      setMessages((prev) =>
        prev.map((msg) => {
          if (msg.id === update.message_id) {
            return {
              ...msg,
              delivered_at: update.delivered_at || msg.delivered_at,
              read_at: update.read_at || msg.read_at,
            };
          }
          return msg;
        })
      );
    };

    socketService.onReceiveMessage(handleReceiveMessage);
    socketService.onMessageStatusUpdate(handleStatusUpdate);

    // Load existing messages
    loadMessages();

    return () => {
      socketService.offReceiveMessage(handleReceiveMessage);
      socketService.offMessageStatusUpdate(handleStatusUpdate);
    };
  }, [user.id, actualReceiverId, threadId]);

  useEffect(() => {
    // Join room when socket connects
    if (room && socketService.isConnected()) {
      socketService.joinRoom(room, user.id);
    }
  }, [room, socketService.isConnected()]);

  // Mark messages as read when they're viewed
  useEffect(() => {
    const markMessagesAsRead = async () => {
      if (!receiverId) return;

      // Get unread messages from the sender
      const unreadMessages = messages.filter(
        (msg) =>
          msg.sender_id === actualReceiverId &&
          msg.receiver_id === user.id &&
          !msg.read_at &&
          !markedAsReadRef.current.has(msg.id)
      );

      if (unreadMessages.length > 0) {
        const messageIds = unreadMessages.map((msg) => msg.id);

        try {
          await messageService.markReadMultiple(messageIds);

          // Emit read status via socket
          unreadMessages.forEach((msg) => {
            socketService.emitMessageRead(msg.id, msg.sender_id);
            markedAsReadRef.current.add(msg.id);
          });

          // Update local state
          setMessages((prev) =>
            prev.map((msg) => {
              if (messageIds.includes(msg.id)) {
                return { ...msg, read_at: new Date().toISOString() };
              }
              return msg;
            })
          );
        } catch (error) {
          console.error('Error marking messages as read:', error);
        }
      }
    };

    // Mark as read when messages are visible (debounced)
    const timeoutId = setTimeout(markMessagesAsRead, 500);

    return () => clearTimeout(timeoutId);
  }, [messages, actualReceiverId, user.id]);

  const loadMessages = async () => {
    try {
      setLoading(true);
      const params = {};
      if (actualReceiverId) params.receiver_id = actualReceiverId;
      if (threadId) params.thread_id = threadId;

      const response = await messageService.getMessages(params);
      setMessages(response.data);
    } catch (error) {
      console.error('Error loading messages:', error);
      alert('Failed to load messages');
    } finally {
      setLoading(false);
    }
  };

  const handleMessageSent = (newMessage) => {
    setMessages((prev) => [...prev, newMessage]);
  };

  if (loading) {
    return (
      <div className="flex flex-col h-screen bg-white">
        <div className="text-center text-gray-500 py-8">Loading messages...</div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-white">
      <ChatHeader receiver={receiver} />
      <MessageList messages={messages} currentUserId={user.id} />
      <MessageInput
        receiverId={actualReceiverId}
        threadId={threadId}
        onMessageSent={handleMessageSent}
        socketService={socketService}
        currentUserId={user.id}
      />
    </div>
  );
}

export default Chat;

