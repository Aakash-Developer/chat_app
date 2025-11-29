<?php

namespace App\Http\Controllers;

use App\Jobs\EmitMessageToSocketServer;
use App\Models\Message;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class WebhookController extends Controller
{
    /**
     * Handle CRM webhook requests.
     */
    public function crm(Request $request)
    {
        // Log the webhook request for debugging
        Log::info('CRM Webhook received', [
            'headers' => $request->headers->all(),
            'body' => $request->all(),
        ]);

        // Validate webhook data (customize based on your CRM's webhook format)
        $request->validate([
            'sender_id' => 'required|exists:users,id',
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

        // Create message from CRM webhook
        $message = Message::create([
            'sender_id' => $request->sender_id,
            'receiver_id' => $request->receiver_id,
            'thread_id' => $request->thread_id,
            'content' => $request->content,
        ]);

        // Load relationships
        $message->load(['sender', 'receiver', 'thread', 'attachments']);

        // Dispatch job to emit message to socket server
        EmitMessageToSocketServer::dispatch($message);

        return response()->json([
            'message' => 'Webhook processed successfully',
            'message_id' => $message->id,
        ], 201);
    }
}

