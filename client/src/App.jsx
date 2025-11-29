import { useState, useEffect } from 'react';
import Login from './components/Login';
import Chat from './components/Chat';
import UserList from './components/UserList';
import NotificationToast from './components/NotificationToast';
import { authService } from './services/api';
import api from './services/api';
import socketService from './services/socket';

function App() {
  const [user, setUser] = useState(null);
  const [selectedReceiver, setSelectedReceiver] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState(null);

  useEffect(() => {
    // Check if user is already logged in
    const token = localStorage.getItem('auth_token');
    const storedUser = localStorage.getItem('user');

    if (token && storedUser) {
      // Verify token is still valid
      const timeoutId = setTimeout(() => {
        // Timeout after 10 seconds - assume API is unreachable
        console.error('Auth check timed out');
        setLoading(false);
      }, 10000);

      authService
        .me()
        .then((response) => {
          clearTimeout(timeoutId);
          setUser(response.data);
          setLoading(false);
        })
        .catch((error) => {
          clearTimeout(timeoutId);
          // Token invalid or API error, clear storage
          console.error('Auth check failed:', error);
          localStorage.removeItem('auth_token');
          localStorage.removeItem('user');
          setLoading(false);
        });
    } else {
      setLoading(false);
    }
  }, []);

  const handleLogin = (userData) => {
    setUser(userData);
    // Connect to socket after login
    socketService.connect();

    // Set up callback to notify when socket connects
    socketService.setOnConnectCallback(() => {
      // Notify socket server that user is online immediately when connected
      socketService.notifyUserOnline(userData.id);
    });

    // Also try after a short delay as backup
    setTimeout(() => {
      if (socketService.isConnected()) {
        socketService.notifyUserOnline(userData.id);
      }
    }, 500);
  };

  // Setup global listener for messages from other conversations
  useEffect(() => {
    if (!user) return;

    // Set up callback to notify when socket connects
    socketService.setOnConnectCallback(() => {
      socketService.notifyUserOnline(user.id);
    });

    // Notify server when user comes online (if already connected)
    if (socketService.isConnected()) {
      socketService.notifyUserOnline(user.id);
    }

    // Global message handler for notifications
    const handleGlobalMessage = (message) => {
      // Only show notification if:
      // 1. Message is for current user
      // 2. Not currently viewing chat with this sender
      // 3. Message hasn't been read yet
      if (
        message.receiver_id === user.id &&
        message.sender_id !== selectedReceiver?.id &&
        !message.read_at
      ) {
        setNotification({
          message,
          senderName: message.sender?.name || 'Unknown',
          content: message.content || 'Sent an attachment',
          senderId: message.sender_id,
        });
      }
    };

    socketService.onReceiveMessage(handleGlobalMessage);

    return () => {
      socketService.offReceiveMessage(handleGlobalMessage);
    };
  }, [user, selectedReceiver]);

  const handleLogout = async () => {
    try {
      await authService.logout();
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      localStorage.removeItem('auth_token');
      localStorage.removeItem('user');
      socketService.disconnect();
      setUser(null);
      setSelectedReceiver(null);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen w-screen">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-lg text-gray-700 font-medium">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-gray-50">
      <div className="flex flex-col w-80 border-r border-gray-200 bg-white shadow-lg">
        <UserList currentUser={user} onSelectUser={setSelectedReceiver} />
        <div className="px-4 m-2 p-2 bg-gray-200 rounded-md  flex justify-between items-center border-gray-200 bg-white mt-auto bg-slate-200">
          <div className="flex items-center justify-between w-full">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-blue-500 text-white flex items-center justify-center font-semibold text-lg">
                {user.name.charAt(0).toUpperCase()}
              </div>
              <div>
                <div className="font-semibold text-gray-900">{user.name}</div>
                <div className="text-sm text-gray-600">{user.email}</div>
              </div>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="px-4 py-2   text-xs  bg-red-500 hover:bg-red-600 text-white rounded-md font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
          >
            Logout
          </button>
        </div>
      </div>
      <div className="flex-1 flex flex-col">
        {selectedReceiver ? (
          <Chat
            user={user}
            receiver={selectedReceiver}
            receiverId={selectedReceiver.id}
            onNewMessageFromOther={(notif) => {
              setNotification(notif);
            }}
          />
        ) : (
          <div className="flex-1 flex items-center justify-center bg-gray-100">
            <div className="text-center text-gray-500">
              <h2 className="text-2xl font-bold mb-2">Welcome to Chat App</h2>
              <p className="text-lg">Select a user from the sidebar to start chatting</p>
            </div>
          </div>
        )}
      </div>


      {notification && (
        <NotificationToast
          notification={notification}
          onClose={() => setNotification(null)}
          onClick={async (senderId) => {
            // Switch to chat with the sender
            try {
              // Try to fetch user details
              const response = await api.get('/users');
              const senderUser = response.data.find(u => u.id === senderId);

              if (senderUser) {
                setSelectedReceiver(senderUser);
              } else {
                // Fallback to basic user object
                setSelectedReceiver({
                  id: senderId,
                  name: notification.senderName,
                  email: ''
                });
              }
            } catch (error) {
              // Fallback to basic user object
              setSelectedReceiver({
                id: senderId,
                name: notification.senderName,
                email: ''
              });
            }
            setNotification(null);
          }}
        />
      )}
    </div>
  );
}

export default App;
