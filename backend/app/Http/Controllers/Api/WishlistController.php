<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\MenuItem;

class WishlistController extends Controller
{
    /**
     * Display the authenticated user's wishlist items.
     */
    public function index(Request $request)
    {
        $wishlistItems = $request->user()
            ->wishlist()
            ->with('restaurant')
            ->orderBy('name', 'asc')
            ->get()
            ->map(function ($item) {
                // Inject the boolean is_wishlisted flag as true for items in the wishlist
                $item->is_wishlisted = true;
                return $item;
            });

        return response()->json([
            'status' => 'success',
            'message' => 'Wishlist items retrieved successfully',
            'data' => $wishlistItems
        ]);
    }

    /**
     * Toggle wishlist status of a menu item.
     */
    public function toggle(Request $request)
    {
        $request->validate([
            'menu_item_id' => 'required|integer|exists:menu_items,id',
        ]);

        $user = $request->user();
        $itemId = $request->menu_item_id;

        // Check if already wishlisted
        $exists = $user->wishlist()->where('menu_item_id', $itemId)->exists();

        if ($exists) {
            $user->wishlist()->detach($itemId);
            $favorited = false;
            $message = 'Removed from wishlist successfully';
        } else {
            $user->wishlist()->attach($itemId);
            $favorited = true;
            $message = 'Added to wishlist successfully';
        }

        return response()->json([
            'status' => 'success',
            'message' => $message,
            'data' => [
                'favorited' => $favorited
            ]
        ]);
    }
}
