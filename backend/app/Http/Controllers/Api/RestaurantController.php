<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Restaurant;
use Illuminate\Http\Request;

class RestaurantController extends Controller
{
    /**
     * Display a listing of active restaurants, with optional search and category filters.
     */
    public function index(Request $request)
    {
        $query = Restaurant::query()->where('is_active', true);

        // Filter by search query (name, description, or category matching)
        if ($request->has('search') && !empty($request->search)) {
            $searchTerm = '%' . $request->search . '%';
            $query->where(function ($q) use ($searchTerm) {
                $q->where('name', 'like', $searchTerm)
                  ->orWhere('description', 'like', $searchTerm)
                  ->orWhere('category', 'like', $searchTerm);
            });
        }

        // Filter by category tag (ignoring "All")
        if ($request->has('category') && !empty($request->category) && $request->category !== 'All') {
            $query->where('category', $request->category);
        }

        // Filter by minimum rating (e.g. 4.5)
        if ($request->has('min_rating') && !empty($request->min_rating)) {
            $query->where('rating', '>=', floatval($request->min_rating));
        }

        // Filter by maximum distance in km (e.g. 5.0)
        if ($request->has('max_distance') && !empty($request->max_distance)) {
            $query->where('distance', '<=', floatval($request->max_distance));
        }

        // Order by highest rating first
        $restaurants = $query->orderBy('rating', 'desc')->get();

        return response()->json([
            'status' => 'success',
            'message' => 'Restaurants retrieved successfully',
            'data' => $restaurants
        ]);
    }

    /**
     * Update the active status of the restaurant.
     */
    public function updateStatus(Request $request)
    {
        $user = $request->user();
        $restaurant = $user->restaurant;

        if (!$restaurant) {
            return response()->json([
                'status' => 'error',
                'message' => 'Restaurant not found for this seller'
            ], 404);
        }

        $validator = \Illuminate\Support\Facades\Validator::make($request->all(), [
            'is_active' => 'required|boolean'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation error',
                'errors' => $validator->errors()
            ], 422);
        }

        $restaurant->update([
            'is_active' => $request->is_active
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Restaurant status updated successfully',
            'data' => $restaurant
        ]);
    }

    /**
     * Update restaurant profile details (including photo).
     */
    public function updateProfile(Request $request)
    {
        $user = $request->user();
        $restaurant = $user->restaurant;

        if (!$restaurant) {
            return response()->json([
                'status' => 'error',
                'message' => 'Restaurant not found for this seller'
            ], 404);
        }

        $request->validate([
            'name' => 'required|string|max:200',
            'description' => 'nullable|string|max:1000',
            'address' => 'required|string|max:500',
            'category' => 'required|string|max:100',
            'image' => 'nullable|image|max:10240', // 10MB limit
            'image_url' => 'nullable|string|max:500',
        ]);

        $imageUrl = $restaurant->image_url;
        if ($request->hasFile('image')) {
            $path = $request->file('image')->store('restaurants', 'public');
            $imageUrl = asset('storage/' . $path);
        } elseif ($request->has('image_url') && !empty($request->image_url)) {
            $imageUrl = $request->image_url;
        }

        $restaurant->update([
            'name' => $request->name,
            'description' => $request->description,
            'address' => $request->address,
            'category' => $request->category,
            'image_url' => $imageUrl,
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Restaurant profile updated successfully',
            'data' => $restaurant
        ]);
    }
}
