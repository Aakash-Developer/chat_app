import { useState, useEffect } from 'react';
import api from '../services/api';
import socketService from '../services/socket';

function UserList({ currentUser, onSelectUser }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [onlineUsers, setOnlineUsers] = useState(new Set());
  const [userLastActive, setUserLastActive] = useState(new Map());

  useEffect(() => {
    loadUsers();
    loadOnlineUsers();

    // Listen for user status changes (real-time updates)
    const handleStatusChange = (data) => {
      const { user_id, status, last_active } = data;

      setOnlineUsers(prev => {
        const newSet = new Set(prev);
        if (status === 'online') {
          newSet.add(user_id);
        } else {
          newSet.delete(user_id);
        }
        return newSet;
      });

      // Always update last_active when provided
      if (last_active !== undefined) {
        setUserLastActive(prev => {
          const newMap = new Map(prev);
          newMap.set(user_id, last_active);
          return newMap;
        });
      }
    };

    socketService.onUserStatusChange(handleStatusChange);

    // Check status more frequently initially, then less frequently
    const quickInterval = setInterval(loadOnlineUsers, 5000); // Check every 5 seconds
    const slowInterval = setInterval(loadOnlineUsers, 30000); // Also check every 30 seconds

    return () => {
      socketService.offUserStatusChange(handleStatusChange);
      clearInterval(quickInterval);
      clearInterval(slowInterval);
    };
  }, []);

  const loadUsers = async () => {
    try {
      const response = await api.get('/users');
      setUsers(response.data);
    } catch (error) {
      console.error('Error loading users:', error);
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  const loadOnlineUsers = async () => {
    try {
      const socketUrl = import.meta.env.VITE_SOCKET_URL || 'http://localhost:3001';
      const response = await fetch(`${socketUrl}/users/online`);
      const data = await response.json();

      if (data.success && data.users) {
        // Separate online and offline users
        const onlineSet = new Set();
        const activeMap = new Map();

        data.users.forEach(u => {
          if (u.status === 'online') {
            onlineSet.add(u.user_id);
          }
          // Store last_active for all users (online and offline)
          if (u.last_active) {
            activeMap.set(u.user_id, u.last_active);
          }
        });

        setOnlineUsers(onlineSet);

        // Merge with existing last active times (don't lose offline users' times)
        setUserLastActive(prev => {
          const merged = new Map(prev);
          activeMap.forEach((value, key) => {
            merged.set(key, value);
          });
          return merged;
        });
      }
    } catch (error) {
      console.error('Error loading online users:', error);
    }
  };

  const formatLastActive = (timestamp) => {
    if (!timestamp) return null;

    try {
      const date = new Date(timestamp);
      // Check if date is valid
      if (isNaN(date.getTime())) {
        return null;
      }

      const now = new Date();
      const diffMs = now - date;
      const diffMins = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMins / 60);
      const diffDays = Math.floor(diffHours / 24);

      if (diffMins < 1) {
        return 'Just now';
      } else if (diffMins < 60) {
        return `${diffMins}m ago`;
      } else if (diffHours < 24) {
        return `${diffHours}h ago`;
      } else if (diffDays === 1) {
        return 'Yesterday';
      } else if (diffDays < 7) {
        return `${diffDays}d ago`;
      } else {
        return date.toLocaleDateString();
      }
    } catch (error) {
      console.error('Error formatting last active:', error);
      return null;
    }
  };

  if (loading) {
    return (
      <div className="p-4 text-center text-gray-500">
        Loading users...
      </div>
    );
  }

  return (
    <div className="w-full  flex flex-col bg-gray-50">
      <div className="p-4 border-b border-gray-300 bg-white">
        <h3 className="text-lg font-semibold text-gray-800">Users</h3>
      </div>
      <div className="flex-1 overflow-y-auto p-2  space-y-2">
        {users
          .filter((user) => user.id !== currentUser.id)
          .map((user) => {
            const isOnline = onlineUsers.has(user.id);
            const lastActive = userLastActive.get(user.id);

            return (
              <div
                key={user.id}
                onClick={() => onSelectUser(user)}
                className="flex items-center gap-3 p-4 cursor-pointer  bg-slate-200 rounded-md hover:bg-gray-100 transition-colors"
              >
                <div className="relative flex-shrink-0">
                  <div className="w-10 h-10 rounded-full bg-blue-500 text-white flex items-center justify-center font-bold">
                    {user.name.charAt(0)}
                  </div>
                  {isOnline && (
                    <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white rounded-full"></div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-bold text-sm text-gray-900 truncate">
                      {user.name}
                    </div>
                    <div className="text-xs text-gray-500">
                      {lastActive && formatLastActive(lastActive)
                        ? `Last seen ${formatLastActive(lastActive)}`
                        : ""}
                    </div>
                  </div>
                  <div className="mt-0.5">
                    {isOnline ? (
                      <span className="text-xs text-green-600 font-medium">Online</span>
                    ) : (
                      <span className="text-xs text-gray-500">
                        {lastActive && formatLastActive(lastActive)
                          ? `Last seen ${formatLastActive(lastActive)}`
                          : 'Offline'}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
      </div>
    </div>
  );
}

export default UserList;
