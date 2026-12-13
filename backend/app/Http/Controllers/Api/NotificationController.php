<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Notification;
use Illuminate\Http\Request;

class NotificationController extends Controller
{
    /**
     * Retrieve authenticated user's notifications.
     */
    public function index(Request $request)
    {
        $notifications = $request->user()
            ->notifications()
            ->orderBy('created_at', 'desc')
            ->limit(50)
            ->get();

        return response()->json([
            'status' => 'success',
            'message' => 'Notifications retrieved successfully',
            'data' => $notifications
        ]);
    }

    /**
     * Mark a single notification or all notifications as read.
     */
    public function markRead(Request $request, $id = null)
    {
        $user = $request->user();

        if ($id) {
            $notification = $user->notifications()->findOrFail($id);
            $notification->update(['is_read' => true]);
        } else {
            $user->notifications()->where('is_read', false)->update(['is_read' => true]);
        }

        return response()->json([
            'status' => 'success',
            'message' => 'Notifications marked as read successfully'
        ]);
    }
}
