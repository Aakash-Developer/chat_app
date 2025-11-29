<?php

namespace App\Jobs;

use App\Models\Message;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class EmitMessageToSocketServer implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    /**
     * Create a new job instance.
     */
    public function __construct(
        public Message $message
    ) {
        //
    }

    /**
     * Execute the job.
     */
    public function handle(): void
    {
        try {
            // Reload message with relationships
            $this->message->load(['sender', 'receiver', 'thread', 'attachments']);
            
            $socketServerUrl = env('SOCKET_SERVER_URL', 'http://localhost:3001');
            $endpoint = $socketServerUrl.'/message';

            $data = [
                'id' => $this->message->id,
                'sender_id' => $this->message->sender_id,
                'receiver_id' => $this->message->receiver_id,
                'thread_id' => $this->message->thread_id,
                'content' => $this->message->content,
                'created_at' => $this->message->created_at->toISOString(),
                'delivered_at' => $this->message->delivered_at?->toISOString(),
                'read_at' => $this->message->read_at?->toISOString(),
                'sender' => [
                    'id' => $this->message->sender->id,
                    'name' => $this->message->sender->name,
                    'email' => $this->message->sender->email,
                ],
            ];

            if ($this->message->receiver) {
                $data['receiver'] = [
                    'id' => $this->message->receiver->id,
                    'name' => $this->message->receiver->name,
                    'email' => $this->message->receiver->email,
                ];
            }

            if ($this->message->attachments->count() > 0) {
                $data['attachments'] = $this->message->attachments->map(function ($attachment) {
                    return [
                        'id' => $attachment->id,
                        'file_name' => $attachment->file_name,
                        'file_path' => $attachment->file_path,
                        'file_type' => $attachment->file_type,
                        'file_size' => $attachment->file_size,
                        'mime_type' => $attachment->mime_type,
                    ];
                })->toArray();
            }

            $response = Http::timeout(5)->post($endpoint, $data);

            if (! $response->successful()) {
                Log::warning('Failed to emit message to socket server', [
                    'message_id' => $this->message->id,
                    'status' => $response->status(),
                    'body' => $response->body(),
                ]);
            }
        } catch (\Exception $e) {
            Log::error('Error emitting message to socket server', [
                'message_id' => $this->message->id,
                'error' => $e->getMessage(),
            ]);

            // Re-throw to mark job as failed
            throw $e;
        }
    }
}

