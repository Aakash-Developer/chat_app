# Online Status & Active Indicators Feature

This document explains the implementation of user online/offline status tracking and active indicators in the chat application.

## Features

1. **Online/Offline Status Tracking**
   - Users are automatically marked as online when they connect via Socket.io
   - Status updates in real-time as users connect/disconnect
   - Last active timestamp is tracked for offline users

2. **Chat Header Enhancement**
   - Shows the actual user's name (not "Chat with User 3")
   - Displays online status with green indicator
   - Shows "Last seen" timestamp for offline users

3. **User List Indicators**
   - Green dot indicator next to avatar for online users
   - Shows "Online" text for active users
   - Shows "Last seen X ago" for offline users

## Implementation Details

### Socket Server (`socket_server/index.js`)

1. **User Tracking**:
   - `onlineUsers` Set - Tracks which user IDs are currently online
   - `userLastActive` Map - Stores last active timestamp for each user
   - `userSockets` Map - Maps user_id to socket_id

2. **Events**:
   - `user_online` - Client emits when user logs in
   - `user_activity` - Client emits for typing/activity updates
   - `user_status_change` - Server broadcasts when status changes

3. **Endpoints**:
   - `GET /users/online` - Returns list of online users
   - `GET /users/:userId/status` - Returns specific user's status

### Client Components

#### ChatHeader Component (`client/src/components/ChatHeader.jsx`)
- Receives `receiver` object with user details
- Shows user avatar with online indicator
- Displays user name and status
- Updates status in real-time via socket events
- Formats "last seen" time (e.g., "5 minutes ago", "Yesterday")

#### UserList Component (`client/src/components/UserList.jsx`)
- Shows green dot indicator for online users
- Displays online/offline status for each user
- Updates in real-time when users come online/offline
- Shows last active time for offline users

#### Socket Service (`client/src/services/socket.js`)
- `notifyUserOnline(userId)` - Notifies server user is online
- `notifyUserActivity(userId)` - Notifies server of user activity
- `onUserStatusChange(callback)` - Listens for status updates
- `offUserStatusChange(callback)` - Removes status listener

## Usage

### Automatic Tracking
When a user logs in:
1. Socket connects
2. App.jsx calls `socketService.notifyUserOnline(userId)`
3. Server marks user as online
4. All connected clients receive `user_status_change` event
5. UI updates automatically

### Manual Status Check
```javascript
// Check specific user status
const response = await fetch('http://localhost:3001/users/123/status');
const data = await response.json();
// Returns: { success: true, user_id: 123, status: 'online', last_active: '...' }
```

### Chat Header Display
```jsx
<ChatHeader receiver={receiver} />
// Shows:
// - User avatar with green dot (if online)
// - User name
// - "Online" or "Last seen 5 minutes ago"
```

## Status Formats

### Online
- Shows green dot indicator
- Displays "Online" text

### Offline
- Shows "Last seen X ago" with formats:
  - "Just now" (< 1 minute)
  - "5 minutes ago" (< 1 hour)
  - "2 hours ago" (< 24 hours)
  - "Yesterday" (1 day ago)
  - "3 days ago" (< 7 days)
  - Date format (older)

## Real-time Updates

Status changes are broadcast instantly:
- User connects → All clients see them as online
- User disconnects → All clients see them as offline with timestamp
- Status updates every 30 seconds (checking for changes)

## Testing

1. **Test Online Status**:
   - Open app in two browsers (different users)
   - See green indicators appear when users are online

2. **Test Last Active**:
   - Disconnect one user
   - See "Last seen X ago" appear in chat header and user list

3. **Test Real-time Updates**:
   - Have User A open chat with User B
   - User B closes browser
   - User A should see status change to offline

