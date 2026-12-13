<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\MenuItem;
use App\Support\GeoDistance;
use Illuminate\Http\Request;

class MenuItemController extends Controller
{
    /**
     * Display a listing of available menu items, with optional search filter.
     */
    public function index(Request $request)
    {
        // Eager load restaurant details to show restaurant name and slug on frontend
        $query = MenuItem::query()->with('restaurant')->where('is_available', true);

        $validated = $request->validate([
            'restaurant_id' => 'sometimes|integer|exists:restaurants,id',
            'max_distance' => 'sometimes|numeric|min:0',
            'latitude' => 'required_with:longitude,max_distance|numeric|between:-90,90',
            'longitude' => 'required_with:latitude,max_distance|numeric|between:-180,180',
        ]);
        if (isset($validated['restaurant_id'])) {
            $query->where('restaurant_id', $validated['restaurant_id']);
        }

        // Search by name, description, category, or parent restaurant name
        if ($request->has('search') && !empty($request->search)) {
            $searchTerm = '%' . $request->search . '%';
            $query->where(function ($q) use ($searchTerm) {
                $q->where('name', 'like', $searchTerm)
                  ->orWhere('description', 'like', $searchTerm)
                  ->orWhere('category', 'like', $searchTerm)
                  ->orWhereHas('restaurant', function ($rq) use ($searchTerm) {
                      $rq->where('name', 'like', $searchTerm);
                  });
            });
        }

        // Filter by food category (ignoring "All")
        if ($request->has('category') && !empty($request->category) && $request->category !== 'All') {
            $query->where('category', $request->category);
        }

        // Filter by price range
        if ($request->has('min_price') && !empty($request->min_price)) {
            $query->where('price', '>=', floatval($request->min_price));
        }
        if ($request->has('max_price') && !empty($request->max_price)) {
            $query->where('price', '<=', floatval($request->max_price));
        }

        // Filter by parent restaurant rating
        if ($request->has('min_rating') && !empty($request->min_rating)) {
            $query->whereHas('restaurant', function ($q) use ($request) {
                $q->where('rating', '>=', floatval($request->min_rating));
            });
        }

        // Sort alphabetically by food name
        $menuItems = $query->orderBy('name', 'asc')->get();
        if (isset($validated['max_distance'])) {
            $menuItems = $menuItems->filter(function ($item) use ($validated) {
                $restaurant = $item->restaurant;
                if (!$restaurant || $restaurant->latitude === null || $restaurant->longitude === null) {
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

        // Check if user is authenticated (via Sanctum) to inject wishlist status
        $user = auth('sanctum')->user();
        if ($user) {
            $wishlistIds = $user->wishlist()->pluck('menu_items.id')->toArray();
            $menuItems->map(function ($item) use ($wishlistIds) {
                $item->is_wishlisted = in_array($item->id, $wishlistIds);
                return $item;
            });
        } else {
            $menuItems->map(function ($item) {
                $item->is_wishlisted = false;
                return $item;
            });
        }

        return response()->json([
            'status' => 'success',
            'message' => 'Menu items retrieved successfully',
            'data' => $menuItems
        ]);
    }

    /**
     * Display the specified menu item detail.
     */
    public function show($idOrSlug)
    {
        $menuItem = MenuItem::with('restaurant')
            ->where('id', $idOrSlug)
            ->orWhere('slug', $idOrSlug)
            ->firstOrFail();

        // Inject wishlist status if user is authenticated
        $user = auth('sanctum')->user();
        if ($user) {
            $menuItem->is_wishlisted = $user->wishlist()->where('menu_item_id', $menuItem->id)->exists();
        } else {
            $menuItem->is_wishlisted = false;
        }

        return response()->json([
            'status' => 'success',
            'message' => 'Menu item retrieved successfully',
            'data' => $menuItem
        ]);
    }

    /**
     * Store a newly created menu item in storage.
     */
    public function store(Request $request)
    {
        $restaurant = $request->user()->restaurant;

        if (!$restaurant) {
            return response()->json([
                'status' => 'error',
                'message' => 'Restaurant profile not found for this user.'
            ], 404);
        }

        $validator = \Illuminate\Support\Facades\Validator::make($request->all(), [
            'name' => 'required|string|max:255',
            'description' => 'nullable|string',
            'price' => 'required|numeric|min:0',
            'category' => 'required|string|max:255',
            'image' => 'nullable|image|mimes:jpeg,png,jpg,gif,svg|max:10240',
            'image_url' => 'nullable|string',
            'is_available' => 'nullable|boolean',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation error',
                'errors' => $validator->errors()
            ], 422);
        }

        $imageUrl = 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&auto=format&fit=crop&q=60';
        if ($request->hasFile('image')) {
            $path = $request->file('image')->store('menu_items', 'public');
            $imageUrl = asset('storage/' . $path);
        } elseif ($request->has('image_url')) {
            $imageUrl = $request->image_url;
        }

        $menuItem = MenuItem::create([
            'restaurant_id' => $restaurant->id,
            'name' => $request->name,
            'slug' => \Illuminate\Support\Str::slug($request->name) . '-' . rand(100, 999),
            'description' => $request->description,
            'price' => floatval($request->price),
            'category' => $request->category,
            'image_url' => $imageUrl,
            'is_available' => $request->has('is_available') ? (bool)$request->is_available : true,
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Menu item created successfully',
            'data' => $menuItem
        ], 201);
    }

    /**
     * Update the specified menu item in storage.
     */
    public function update(Request $request, $id)
    {
        $restaurant = $request->user()->restaurant;

        if (!$restaurant) {
            return response()->json([
                'status' => 'error',
                'message' => 'Restaurant profile not found for this user.'
            ], 404);
        }

        $menuItem = MenuItem::findOrFail($id);

        if ($menuItem->restaurant_id !== $restaurant->id) {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthorized: This menu item does not belong to your restaurant.'
            ], 403);
        }

        $validator = \Illuminate\Support\Facades\Validator::make($request->all(), [
            'name' => 'required|string|max:255',
            'description' => 'nullable|string',
            'price' => 'required|numeric|min:0',
            'category' => 'required|string|max:255',
            'image' => 'nullable|image|mimes:jpeg,png,jpg,gif,svg|max:10240',
            'image_url' => 'nullable|string',
            'is_available' => 'required|boolean',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation error',
                'errors' => $validator->errors()
            ], 422);
        }

        $imageUrl = $menuItem->image_url;
        if ($request->hasFile('image')) {
            $path = $request->file('image')->store('menu_items', 'public');
            $imageUrl = asset('storage/' . $path);
        } elseif ($request->has('image_url')) {
            $imageUrl = $request->image_url;
        }

        $menuItem->update([
            'name' => $request->name,
            'slug' => \Illuminate\Support\Str::slug($request->name) . '-' . $menuItem->id,
            'description' => $request->description,
            'price' => floatval($request->price),
            'category' => $request->category,
            'image_url' => $imageUrl,
            'is_available' => (bool)$request->is_available,
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Menu item updated successfully',
            'data' => $menuItem
        ]);
    }

    /**
     * Remove the specified menu item from storage.
     */
    public function destroy(Request $request, $id)
    {
        $restaurant = $request->user()->restaurant;

        if (!$restaurant) {
            return response()->json([
                'status' => 'error',
                'message' => 'Restaurant profile not found for this user.'
            ], 404);
        }

        $menuItem = MenuItem::findOrFail($id);

        if ($menuItem->restaurant_id !== $restaurant->id) {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthorized: This menu item does not belong to your restaurant.'
            ], 403);
        }

        $menuItem->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Menu item deleted successfully'
        ]);
    }
}
