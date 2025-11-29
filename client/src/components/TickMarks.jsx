// WhatsApp-style tick marks component
function TickMarks({ message }) {
    if (!message) return null;

    // Check if message is read (double blue tick)
    if (message.read_at) {
        return (
            <span className="inline-flex items-center ml-1" title="Read">
                <svg className="w-4 h-4 text-blue-200" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" />
                    <path d="M16.707 9.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 16.586l7.293-7.293a1 1 0 011.414 0z" />
                </svg>
            </span>
        );
    }

    // Check if message is delivered (double gray tick)
    if (message.delivered_at) {
        return (
            <span className="inline-flex items-center ml-1" title="Delivered">
                <svg className="w-4 h-4 text-blue-100" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" />
                    <path d="M16.707 9.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 16.586l7.293-7.293a1 1 0 011.414 0z" />
                </svg>
            </span>
        );
    }

    // Single gray tick - Sent
    return (
        <span className="inline-flex items-center ml-1" title="Sent">
            <svg className="w-4 h-4 text-blue-100 opacity-50" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
            </svg>
        </span>
    );
}

export default TickMarks;
