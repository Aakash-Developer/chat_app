import { useState, useRef } from 'react';
import { messageService, fileService } from '../services/api';

function MessageInput({ receiverId, threadId, onMessageSent, socketService, currentUserId }) {
  const [content, setContent] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!content.trim() && !selectedFile) {
      return;
    }

    try {
      let messageData;

      if (selectedFile) {
        // Upload file
        setUploading(true);
        const formData = new FormData();
        formData.append('file', selectedFile);
        if (receiverId) formData.append('receiver_id', receiverId);
        if (threadId) formData.append('thread_id', threadId);
        if (content) formData.append('content', content);

        const response = await fileService.upload(formData, (progress) => {
          setUploadProgress(progress);
        });

        messageData = response.data.message;

        // Revoke object URL if it was an image
        if (isImageFile(selectedFile)) {
          URL.revokeObjectURL(getPreviewUrl(selectedFile));
        }

        setSelectedFile(null);
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      } else {
        // Send text message
        const response = await messageService.sendMessage({
          receiver_id: receiverId,
          thread_id: threadId,
          content: content.trim(),
        });
        messageData = response.data;
      }

      setContent('');
      setUploadProgress(0);

      if (onMessageSent) {
        onMessageSent(messageData);
      }

      // Optionally emit via socket for immediate feedback
      if (socketService && socketService.isConnected()) {
        const room = threadId ? `thread_${threadId}` :
          receiverId ? `chat_${[currentUserId, receiverId].sort((a, b) => a - b).join('_')}` : null;
        if (room) {
          socketService.sendMessage(room, messageData, currentUserId, receiverId);
        }
      }
    } catch (error) {
      console.error('Error sending message:', error);
      alert('Failed to send message. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        alert('File size must be less than 10MB');
        return;
      }
      setSelectedFile(file);
    }
  };

  const isImageFile = (file) => {
    const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.svg'];
    const imageMimes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/bmp', 'image/svg+xml'];

    const fileName = file.name.toLowerCase();
    const ext = fileName.substring(fileName.lastIndexOf('.'));
    return imageExtensions.includes(ext) || imageMimes.includes(file.type);
  };

  const getPreviewUrl = (file) => {
    return URL.createObjectURL(file);
  };

  const removeFile = () => {
    if (selectedFile) {
      // Revoke object URL to prevent memory leaks
      if (isImageFile(selectedFile)) {
        URL.revokeObjectURL(getPreviewUrl(selectedFile));
      }
    }
    setSelectedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <form onSubmit={handleSubmit} className="border-t border-gray-300 p-4 bg-white">
      {selectedFile && (
        <div className="mb-3">
          {isImageFile(selectedFile) ? (
            <div className="relative inline-block max-w-xs rounded-lg overflow-hidden border border-gray-300 shadow-md">
              <img
                src={getPreviewUrl(selectedFile)}
                alt={selectedFile.name}
                className="max-w-full h-auto max-h-48 object-contain"
              />
              <button
                type="button"
                onClick={removeFile}
                className="absolute top-2 right-2 bg-red-500 hover:bg-red-600 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold shadow-lg transition-colors"
                aria-label="Remove image"
              >
                ×
              </button>
              <div className="absolute bottom-0 left-0 right-0 bg-black/60 text-white text-xs p-2 truncate">
                {selectedFile.name}
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between p-3 bg-gray-100 rounded-lg border border-gray-300">
              <span className="text-sm text-gray-700 truncate flex-1">📎 {selectedFile.name}</span>
              <button
                type="button"
                onClick={removeFile}
                className="ml-3 text-gray-500 hover:text-red-500 font-bold text-xl"
              >
                ×
              </button>
            </div>
          )}
        </div>
      )}
      {uploading && (
        <div className="flex items-center gap-2 mb-3">
          <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-500 transition-all duration-300"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
          <span className="text-sm text-gray-600">{uploadProgress}%</span>
        </div>
      )}
      <div className="flex gap-2 items-center">
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileSelect}
          className="hidden"
          accept="*/*"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="p-2 text-gray-600 hover:text-blue-500 hover:bg-gray-100 rounded-lg transition-colors text-2xl"
          title="Attach file"
        >
          📎
        </button>
        <input
          type="text"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Type a message..."
          className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed"
          disabled={uploading}
        />
        <button
          type="submit"
          disabled={uploading || (!content.trim() && !selectedFile)}
          className="px-6 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-medium transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed disabled:hover:bg-gray-400"
        >
          Send
        </button>
      </div>
    </form>
  );
}

export default MessageInput;

