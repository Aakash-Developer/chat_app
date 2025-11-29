<?php

namespace App\Http\Controllers;

use App\Jobs\EmitMessageToSocketServer;
use App\Models\Message;
use App\Models\MessageAttachment;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class FileController extends Controller
{
    /**
     * Upload a file and create a message with attachment.
     */
    public function upload(Request $request)
    {
        $request->validate([
            'file' => 'required|file|max:10240', // 10MB max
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

        $file = $request->file('file');
        $originalName = $file->getClientOriginalName();
        $fileName = Str::random(40).'.'.$file->getClientOriginalExtension();
        $filePath = $file->storeAs('attachments', $fileName, 'public');

        // Create message
        $message = Message::create([
            'sender_id' => $request->user()->id,
            'receiver_id' => $request->receiver_id,
            'thread_id' => $request->thread_id,
            'content' => $request->content,
        ]);

        // Create attachment
        $attachment = MessageAttachment::create([
            'message_id' => $message->id,
            'file_name' => $originalName,
            'file_path' => $filePath,
            'file_type' => $file->getClientOriginalExtension(),
            'file_size' => $file->getSize(),
            'mime_type' => $file->getMimeType(),
        ]);

        // Load relationships
        $message->load(['sender', 'receiver', 'thread', 'attachments']);

        // Dispatch job to emit message to socket server
        EmitMessageToSocketServer::dispatch($message);

        return response()->json([
            'message' => $message,
            'attachment' => $attachment,
            'file_url' => Storage::url($filePath),
        ], 201);
    }

    /**
     * Download a file attachment.
     */
    public function download(Request $request, $attachment)
    {
        $attachment = MessageAttachment::findOrFail($attachment);
        $user = $request->user();
        $message = $attachment->message;

        // Check if user is authorized to download this attachment
        if ($message->sender_id !== $user->id && $message->receiver_id !== $user->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        if (! Storage::disk('public')->exists($attachment->file_path)) {
            return response()->json(['message' => 'File not found'], 404);
        }

        return Storage::disk('public')->download(
            $attachment->file_path,
            $attachment->file_name
        );
    }
}

