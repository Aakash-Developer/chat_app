<?php

namespace App\Http\Controllers;

use App\Jobs\EmitMessageToSocketServer;
use App\Models\Message;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class MessageController extends Controller
{
    /**
     * Get messages for the authenticated user.
     */
    public function index(Request $request)
    {
        $user = $request->user();
        $threadId = $request->query('thread_id');
        $receiverId = $request->query('receiver_id');

        $query = Message::with(['sender', 'receiver', 'thread', 'attachments'])
            ->where(function ($q) use ($user) {
                $q->where('sender_id', $user->id)
                  ->orWhere('receiver_id', $user->id);
            });

        if ($threadId) {
            $query->where('thread_id', $threadId);
        }

        if ($receiverId) {
            $query->where(function ($q) use ($user, $receiverId) {
                $q->where(function ($q2) use ($user, $receiverId) {
                    $q2->where('sender_id', $user->id)
                       ->where('receiver_id', $receiverId);
                })->orWhere(function ($q2) use ($user, $receiverId) {
                    $q2->where('sender_id', $receiverId)
                       ->where('receiver_id', $user->id);
                });
            });
        }

        $messages = $query->orderBy('created_at', 'asc')->get();

        return response()->json($messages);
    }

    /**
     * Store a new message.
     */
    public function store(Request $request)
    {
        $request->validate([
            'receiver_id' => 'nullable|exists:users,id',
            'thread_id' => 'nullable|exists:threads,id',
            'content' => 'nullable|string',
        ]);

        // At least receiver_id or thread_id must be provided
        if (! $request->receiver_id && ! $request->thread_id) {
            return response()->json([
                'message' => 'Either receiver_id or thread_id must be provided.',
            ], 422);
        }

        $message = Message::create([
            'sender_id' => $request->user()->id,
            'receiver_id' => $request->receiver_id,
            'thread_id' => $request->thread_id,
            'content' => $request->content,
        ]);

        // Load relationships
        $message->load(['sender', 'receiver', 'thread', 'attachments']);

        // Dispatch job to emit message to socket server
        EmitMessageToSocketServer::dispatch($message);

        return response()->json($message, 201);
    }

    /**
     * Show a specific message.
     */
    public function show(Request $request, Message $message)
    {
        $user = $request->user();

        // Check if user is authorized to view this message
        if ($message->sender_id !== $user->id && $message->receiver_id !== $user->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $message->load(['sender', 'receiver', 'thread', 'attachments']);

        return response()->json($message);
    }

    /**
     * Mark message as delivered.
     */
    public function markDelivered(Request $request, Message $message)
    {
        $user = $request->user();

        // Only receiver can mark as delivered
        if ($message->receiver_id !== $user->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        if (! $message->delivered_at) {
            $message->update(['delivered_at' => now()]);
        }

        $message->load(['sender', 'receiver', 'thread', 'attachments']);

        return response()->json($message);
    }

    /**
     * Mark message as read.
     */
    public function markRead(Request $request, Message $message)
    {
        $user = $request->user();

        // Only receiver can mark as read
        if ($message->receiver_id !== $user->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        if (! $message->read_at) {
            $message->update(['read_at' => now()]);
        }

        $message->load(['sender', 'receiver', 'thread', 'attachments']);

        return response()->json($message);
    }

    /**
     * Mark multiple messages as read.
     */
    public function markReadMultiple(Request $request)
    {
        $request->validate([
            'message_ids' => 'required|array',
            'message_ids.*' => 'exists:messages,id',
        ]);

        $user = $request->user();
        $messageIds = $request->message_ids;

        $messages = Message::whereIn('id', $messageIds)
            ->where('receiver_id', $user->id)
            ->whereNull('read_at')
            ->get();

        foreach ($messages as $message) {
            $message->update(['read_at' => now()]);
        }

        return response()->json([
            'message' => 'Messages marked as read',
            'count' => $messages->count(),
        ]);
    }
}

