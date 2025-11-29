import { useState, useEffect } from 'react';
import socketService from '../services/socket';

function ChatHeader({ receiver }) {
    const [isOnline, setIsOnline] = useState(false);
    const [lastActive, setLastActive] = useState(null);

    useEffect(() => {
        if (!receiver) return;

        // Check initial status
        checkUserStatus();

        // Listen for status changes
        const handleStatusChange = (data) => {
            if (data.user_id === receiver.id) {
                setIsOnline(data.status === 'online');
                if (data.last_active) {
                    setLastActive(data.last_active);
                }
            }
        };

        socketService.onUserStatusChange(handleStatusChange);

        // Check status periodically (every 30 seconds)
        const interval = setInterval(checkUserStatus, 30000);

        return () => {
            socketService.offUserStatusChange(handleStatusChange);
            clearInterval(interval);
        };
    }, [receiver]);

    const checkUserStatus = async () => {
        if (!receiver?.id) return;

        try {
            const socketUrl = import.meta.env.VITE_SOCKET_URL || 'http://localhost:3001';
            const response = await fetch(`${socketUrl}/users/${receiver.id}/status`);
            const data = await response.json();

            if (data.success) {
                setIsOnline(data.status === 'online');
                setLastActive(data.last_active);
            }
        } catch (error) {
            console.error('Error checking user status:', error);
            setIsOnline(false);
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

            if (isOnline) {
                return 'Online';
            } else if (diffMins < 1) {
                return 'Just now';
            } else if (diffMins < 60) {
                return `${diffMins} minute${diffMins !== 1 ? 's' : ''} ago`;
            } else if (diffHours < 24) {
                return `${diffHours} hour${diffHours !== 1 ? 's' : ''} ago`;
            } else if (diffDays === 1) {
                return 'Yesterday';
            } else if (diffDays < 7) {
                return `${diffDays} days ago`;
            } else {
                return date.toLocaleDateString();
            }
        } catch (error) {
            console.error('Error formatting last active:', error);
            return null;
        }
    };

    if (!receiver) {
        return (
            <div className="px-4 py-3 border-b border-gray-300 bg-gray-50">
                <h3 className="text-lg font-semibold text-gray-800">Chat</h3>
            </div>
        );
    }

    return (
        <div className="px-4 py-2 border-b border-gray-300 bg-gray-50">
            <div className="flex items-center gap-3">
                <div className="relative">
                    <div className="w-10 h-10 rounded-full uppercase bg-blue-500 flex items-center justify-center text-white font-semibold">
                        {receiver.name?.charAt(0) || 'U'}
                    </div>
                    {isOnline && (
                        <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white rounded-full"></div>
                    )}
                </div>
                <div className="flex-1">
                    <h3 className="text-lg font-semibold text-gray-800 ">
                        {receiver.name || `User ${receiver.id}`}
                    </h3>
                    <p className="text-sm text-gray-600">
                        {isOnline ? (
                            <span className="flex items-center gap-1">
                                {/* <span className="w-2 h-2 bg-green-500 rounded-full"></span> */}
                                Online
                            </span>
                        ) : (
                            <span>
                                {formatLastActive(lastActive)
                                    ? `Last seen ${formatLastActive(lastActive)}`
                                    : 'Offline'}
                            </span>
                        )}
                    </p>
                </div>
            </div>
        </div>
    );
}

export default ChatHeader;

