<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\MenuItem;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;

class CategoryController extends Controller
{
    /**
     * Display a listing of categories for the seller's restaurant.
     */
    public function index(Request $request)
    {
        $restaurant = $request->user()->restaurant;

        if (!$restaurant) {
            return response()->json([
                'status' => 'error',
                'message' => 'Restaurant profile not found for this user.'
            ], 404);
        }

        $categories = Category::where('restaurant_id', $restaurant->id)
            ->orderBy('name', 'asc')
            ->get();

        return response()->json([
            'status' => 'success',
            'message' => 'Categories retrieved successfully',
            'data' => $categories
        ]);
    }

    /**
     * Store a newly created category.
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

        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:255',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation error',
                'errors' => $validator->errors()
            ], 422);
        }

        // Avoid duplicate category names for the same restaurant
        $exists = Category::where('restaurant_id', $restaurant->id)
            ->where('name', $request->name)
            ->exists();

        if ($exists) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation error',
                'errors' => [
                    'name' => ['This category name already exists in your restaurant.']
                ]
            ], 422);
        }

        $category = Category::create([
            'restaurant_id' => $restaurant->id,
            'name' => $request->name,
            'slug' => Str::slug($request->name),
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Category created successfully',
            'data' => $category
        ], 201);
    }

    /**
     * Update the specified category.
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

        $category = Category::findOrFail($id);

        if ($category->restaurant_id !== $restaurant->id) {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthorized: This category does not belong to your restaurant.'
            ], 403);
        }

        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:255',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation error',
                'errors' => $validator->errors()
            ], 422);
        }

        // Check duplicate name excluding itself
        $exists = Category::where('restaurant_id', $restaurant->id)
            ->where('name', $request->name)
            ->where('id', '!=', $id)
            ->exists();

        if ($exists) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation error',
                'errors' => [
                    'name' => ['This category name already exists in your restaurant.']
                ]
            ], 422);
        }

        $oldName = $category->name;
        $newName = $request->name;

        $category->update([
            'name' => $newName,
            'slug' => Str::slug($newName),
        ]);

        // Cascade update matching menu items category strings
        MenuItem::where('restaurant_id', $restaurant->id)
            ->where('category', $oldName)
            ->update(['category' => $newName]);

        return response()->json([
            'status' => 'success',
            'message' => 'Category updated successfully',
            'data' => $category
        ]);
    }

    /**
     * Remove the specified category.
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

        $category = Category::findOrFail($id);

        if ($category->restaurant_id !== $restaurant->id) {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthorized: This category does not belong to your restaurant.'
            ], 403);
        }

        $categoryName = $category->name;
        $category->delete();

        // Fallback matching menu items categories to 'Uncategorized'
        MenuItem::where('restaurant_id', $restaurant->id)
            ->where('category', $categoryName)
            ->update(['category' => 'Uncategorized']);

        return response()->json([
            'status' => 'success',
            'message' => 'Category deleted successfully'
        ]);
    }
}
