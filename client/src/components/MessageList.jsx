import { useEffect, useRef, useState } from 'react';
import { fileService } from '../services/api';
import TickMarks from './TickMarks';

function MessageList({ messages, currentUserId }) {
  const messagesEndRef = useRef(null);
  const [selectedImage, setSelectedImage] = useState(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const isImageFile = (fileName, mimeType) => {
    const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.svg'];
    const imageMimes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/bmp', 'image/svg+xml'];

    const ext = fileName.toLowerCase().substring(fileName.lastIndexOf('.'));
    return imageExtensions.includes(ext) || imageMimes.includes(mimeType);
  };

  const getImageUrl = (attachment) => {
    // Use the storage URL if available, otherwise construct from file_path
    if (attachment.file_path) {
      return fileService.getFileUrl(attachment.file_path);
    }
    return null;
  };

  const handleDownload = async (attachment) => {
    try {
      const response = await fileService.download(attachment.id);
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', attachment.file_name);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error('Download error:', error);
      alert('Failed to download file');
    }
  };

  const openImagePreview = (attachment) => {
    const imageUrl = getImageUrl(attachment);
    if (imageUrl) {
      setSelectedImage({ url: imageUrl, name: attachment.file_name });
    }
  };

  const closeImagePreview = () => {
    setSelectedImage(null);
  };

  return (
    <>
      <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-2 bg-gray-50">
        {messages.length === 0 ? (
          <div className="text-center text-gray-500 mt-8">
            No messages yet. Start a conversation!
          </div>
        ) : (
          messages.map((message) => {
            const isOwn = message.sender_id === currentUserId;

            return (
              <div
                key={message.id}
                className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[70%] rounded-lg px-3 py-2 ${isOwn
                    ? 'bg-blue-500 text-white rounded-br-sm'
                    : 'bg-white text-gray-900 rounded-bl-sm shadow-sm'
                    }`}
                >
                  <div className="flex items-center justify-between gap-3 mb-1">
                    <span className={`text-xs font-semibold ${isOwn ? 'text-blue-100' : 'text-gray-700'}`}>
                      {message.sender?.name || 'Unknown'}
                    </span>
                    <div className="flex items-center gap-1">
                      <span className={`text-xs ${isOwn ? 'text-blue-100' : 'text-gray-500'}`}>
                        {formatTime(message.created_at)}
                      </span>
                      {isOwn && <TickMarks message={message} />}
                    </div>
                  </div>

                  {message.content && (
                    <div className={`text-sm mb-2 ${isOwn ? 'text-white' : 'text-gray-800'}`}>
                      {message.content}
                    </div>
                  )}

                  {message.attachments && message.attachments.length > 0 && (
                    <div className="flex flex-col gap-2 mt-2">
                      {message.attachments.map((attachment) => {
                        const isImage = isImageFile(attachment.file_name, attachment.mime_type);
                        const imageUrl = getImageUrl(attachment);

                        return (
                          <div
                            key={attachment.id}
                            className={`rounded-lg overflow-hidden ${isOwn
                              ? 'bg-blue-400/20 border border-blue-300/30'
                              : 'bg-gray-100 border border-gray-200'
                              }`}
                          >
                            {isImage && imageUrl ? (
                              <div className="relative group">
                                <img
                                  src={imageUrl}
                                  alt={attachment.file_name}
                                  className="max-w-full max-h-40 cursor-pointer hover:opacity-90 transition-opacity"
                                  onClick={() => openImagePreview(attachment)}
                                  onError={(e) => {
                                    // Fallback to download if image fails to load
                                    e.target.style.display = 'none';
                                    e.target.nextSibling.style.display = 'flex';
                                  }}
                                />
                                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                                  <button
                                    onClick={() => openImagePreview(attachment)}
                                    className="bg-white/90 text-gray-800 px-3 py-1 rounded-md text-xs font-medium shadow-lg"
                                  >
                                    View Full Size
                                  </button>
                                </div>
                                {/* Fallback download button (hidden by default) */}
                                <div className="hidden flex items-center justify-between p-2">
                                  <span className={`text-xs truncate ${isOwn ? 'text-white' : 'text-gray-700'}`}>
                                    {attachment.file_name}
                                  </span>
                                  <button
                                    onClick={() => handleDownload(attachment)}
                                    className={`px-2 py-1 rounded text-xs font-medium ${isOwn
                                      ? 'bg-blue-600 hover:bg-blue-700 text-white'
                                      : 'bg-blue-500 hover:bg-blue-600 text-white'
                                      }`}
                                  >
                                    Download
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <div className="flex items-center justify-between p-2">
                                <span className={`text-xs truncate flex-1 ${isOwn ? 'text-white' : 'text-gray-700'}`}>
                                  📎 {attachment.file_name}
                                </span>
                                <button
                                  onClick={() => handleDownload(attachment)}
                                  className={`px-2 py-1 rounded text-xs font-medium ml-2 ${isOwn
                                    ? 'bg-blue-600 hover:bg-blue-700 text-white'
                                    : 'bg-blue-500 hover:bg-blue-600 text-white'
                                    }`}
                                >
                                  Download
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Image Preview Modal */}
      {selectedImage && (
        <div
          className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4"
          onClick={closeImagePreview}
        >
          <div className="relative max-w-7xl max-h-full">
            <button
              onClick={closeImagePreview}
              className="absolute top-4 right-4 bg-white/90 hover:bg-white text-gray-800 rounded-full p-2 shadow-lg z-10 transition-colors"
              aria-label="Close"
            >
              <svg
                className="w-6 h-6"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
            <img
              src={selectedImage.url}
              alt={selectedImage.name}
              className="max-w-full max-h-[90vh] object-contain rounded-lg shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />
            <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 bg-black/70 text-white px-4 py-2 rounded-lg text-sm">
              {selectedImage.name}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default MessageList;
