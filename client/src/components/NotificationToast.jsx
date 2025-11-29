import { useState, useEffect } from 'react';

function NotificationToast({ notification, onClose, onClick }) {
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        if (notification) {
            setIsVisible(true);
            const timer = setTimeout(() => {
                setIsVisible(false);
                setTimeout(onClose, 300); // Wait for animation
            }, 5000);
            return () => clearTimeout(timer);
        }
    }, [notification, onClose]);

    const handleClick = () => {
        if (onClick && notification.senderId) {
            onClick(notification.senderId);
        }
        setIsVisible(false);
        setTimeout(onClose, 300);
    };

    if (!notification || !isVisible) return null;

    return (
        <div
            className="fixed top-4 right-4 z-50 animate-slide-in cursor-pointer"
            onClick={handleClick}
        >
            <div className="bg-white rounded-lg shadow-lg border border-gray-200 p-4 max-w-sm hover:shadow-xl transition-shadow">
                <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center text-white font-semibold flex-shrink-0">
                        {notification.senderName?.charAt(0) || 'U'}
                    </div>
                    <div className="flex-1 min-w-0">
                        <div className="font-semibold text-gray-900 text-sm">
                            {notification.senderName || 'New Message'}
                        </div>
                        <div className="text-gray-600 text-sm truncate mt-1">
                            {notification.content || 'You have a new message'}
                        </div>
                    </div>
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            setIsVisible(false);
                            setTimeout(onClose, 300);
                        }}
                        className="text-gray-400 hover:text-gray-600 ml-2"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>
            </div>
        </div>
    );
}

export default NotificationToast;
