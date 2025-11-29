<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\FileController;
use App\Http\Controllers\MessageController;
use App\Http\Controllers\UserController;
use App\Http\Controllers\WebhookController;
use Illuminate\Support\Facades\Route;

// Public routes
Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);

// Webhook route (no auth required)
Route::post('/webhook/crm', [WebhookController::class, 'crm']);

// Protected routes (require authentication)
Route::middleware('auth:sanctum')->group(function () {
    // Auth routes
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);

    // User routes
    Route::get('/users', [UserController::class, 'index']);

    // Message routes
    Route::get('/messages', [MessageController::class, 'index']);
    Route::post('/messages', [MessageController::class, 'store']);
    Route::get('/messages/{message}', [MessageController::class, 'show']);
    Route::post('/messages/{message}/delivered', [MessageController::class, 'markDelivered']);
    Route::post('/messages/{message}/read', [MessageController::class, 'markRead']);
    Route::post('/messages/read', [MessageController::class, 'markReadMultiple']);

    // File upload route
    Route::post('/upload', [FileController::class, 'upload']);
    Route::get('/download/{attachment}', [FileController::class, 'download']);
});

