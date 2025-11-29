# Message Filtering - Handling Messages from Other Conversations

This document explains how the chat system handles messages when you're viewing one conversation but receiving messages from other users.

## Problem

When you have a chat open with User A, and User B sends you a message, you don't want:
- User B's messages appearing in the User A chat
- Missing notifications about messages from User B

## Solution

### 1. Message Filtering in Chat Component

The `Chat` component now filters all incoming messages to only show messages that belong to the current conversation:

```javascript
// Check if message belongs to current conversation
if (threadId) {
  belongsToCurrentConversation = message.thread_id === threadId;
} else if (receiverId) {
  // Direct conversation - must be between current user and selected receiver
  const isFromCurrentReceiver = message.sender_id === receiverId && message.receiver_id === user.id;
  const isToCurrentReceiver = message.sender_id === user.id && message.receiver_id === receiverId;
  belongsToCurrentConversation = isFromCurrentReceiver || isToCurrentReceiver;
}
```

### 2. Delivery Status Still Updated

Even if a message doesn't belong to the current conversation, it's still marked as delivered:

```javascript
// Always mark as delivered if we're the receiver (regardless of which conversation)
if (message.receiver_id === user.id && !message.delivered_at) {
  messageService.markDelivered(message.id);
  socketService.emitMessageDelivered(message.id, message.sender_id);
}
```

This ensures read receipts work correctly for all messages.

### 3. Notification System

When a message arrives from a different conversation:
- A notification toast appears in the top-right corner
- Shows sender name and message preview
- Clicking the notification switches to that conversation
- Notification auto-dismisses after 5 seconds

### 4. How It Works

**Scenario:** You're chatting with User A, User B sends you a message

1. Socket receives message from User B
2. Message is marked as delivered (for tick marks)
3. Chat component checks: Does this belong to current conversation (User A)?
   - ❌ No → Message is NOT added to chat
   - ✅ Notification is shown instead
4. If you click notification → Switches to chat with User B
5. When you switch to User B's chat → Message appears there

## Benefits

✅ **Clean separation** - Each chat only shows its own messages
✅ **Notifications** - You know when others message you
✅ **Read receipts work** - Delivery status updated for all messages
✅ **Easy switching** - Click notification to switch conversations

## Technical Details

### Socket Room Structure

Messages are broadcast to rooms based on conversation:
- Direct chat: `chat_{user1_id}_{user2_id}` (sorted IDs)
- Thread: `thread_{thread_id}`

### Message Flow

1. **Laravel creates message** → Dispatches `EmitMessageToSocketServer` job
2. **Job sends to socket server** → POST to `/message`
3. **Socket server broadcasts** → Emits to appropriate room
4. **Client receives** → Multiple listeners:
   - Chat component (filters for current conversation)
   - App component (shows notifications for other conversations)

This ensures messages appear in the right place at the right time!

