<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Restaurant;
use App\Support\GeoDistance;
use Illuminate\Http\Request;

class RestaurantController extends Controller
{
    /**
     * Display a listing of active restaurants, with optional search and category filters.
     */
    public function index(Request $request)
    {
        $validated = $request->validate([
            'max_distance' => 'sometimes|numeric|min:0',
            'latitude' => 'required_with:longitude,max_distance|numeric|between:-90,90',
            'longitude' => 'required_with:latitude,max_distance|numeric|between:-180,180',
        ]);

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

        // Order by highest rating first
        $restaurants = $query->orderBy('rating', 'desc')->get();
        if (isset($validated['max_distance'])) {
            $restaurants = $restaurants->filter(function ($restaurant) use ($validated) {
                if ($restaurant->latitude === null || $restaurant->longitude === null) {
                    return false;
                }

                $distance = GeoDistance::kilometers(
                    (float) $validated['latitude'],
                    (float) $validated['longitude'],
                    (float) $restaurant->latitude,
                    (float) $restaurant->longitude
                );

                return $distance <= (float) $validated['max_distance'];
            })->values();
        }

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
            'latitude' => 'nullable|required_with:longitude|numeric|between:-90,90',
            'longitude' => 'nullable|required_with:latitude|numeric|between:-180,180',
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
            'latitude' => $request->latitude,
            'longitude' => $request->longitude,
            'image_url' => $imageUrl,
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Restaurant profile updated successfully',
            'data' => $restaurant
        ]);
    }
}
