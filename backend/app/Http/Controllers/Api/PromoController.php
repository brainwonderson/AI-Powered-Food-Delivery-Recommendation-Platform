<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Promo;
use App\Models\Restaurant;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class PromoController extends Controller
{
    /**
     * Display a listing of promos for the seller's restaurant.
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

        $promos = Promo::where('restaurant_id', $restaurant->id)
            ->orderBy('created_at', 'desc')
            ->get();

        return response()->json([
            'status' => 'success',
            'message' => 'Promos retrieved successfully',
            'data' => $promos
        ]);
    }

    /**
     * Store a newly created promo.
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
            'code' => 'required|string|max:50|unique:promos,code',
            'discount_type' => 'required|string|in:percentage,fixed',
            'discount_value' => 'required|numeric|min:0',
            'min_order_amount' => 'nullable|numeric|min:0',
            'is_active' => 'nullable|boolean',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation error',
                'errors' => $validator->errors()
            ], 422);
        }

        $promo = Promo::create([
            'restaurant_id' => $restaurant->id,
            'code' => strtoupper($request->code),
            'discount_type' => $request->discount_type,
            'discount_value' => floatval($request->discount_value),
            'min_order_amount' => floatval($request->input('min_order_amount', 0)),
            'is_active' => $request->has('is_active') ? (bool)$request->is_active : true,
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Promo created successfully',
            'data' => $promo
        ], 201);
    }

    /**
     * Update the specified promo.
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

        $promo = Promo::findOrFail($id);

        if ($promo->restaurant_id !== $restaurant->id) {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthorized: This promo does not belong to your restaurant.'
            ], 403);
        }

        $validator = Validator::make($request->all(), [
            'code' => 'required|string|max:50|unique:promos,code,' . $id,
            'discount_type' => 'required|string|in:percentage,fixed',
            'discount_value' => 'required|numeric|min:0',
            'min_order_amount' => 'nullable|numeric|min:0',
            'is_active' => 'required|boolean',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation error',
                'errors' => $validator->errors()
            ], 422);
        }

        $promo->update([
            'code' => strtoupper($request->code),
            'discount_type' => $request->discount_type,
            'discount_value' => floatval($request->discount_value),
            'min_order_amount' => floatval($request->input('min_order_amount', 0)),
            'is_active' => (bool)$request->is_active,
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Promo updated successfully',
            'data' => $promo
        ]);
    }

    /**
     * Remove the specified promo.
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

        $promo = Promo::findOrFail($id);

        if ($promo->restaurant_id !== $restaurant->id) {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthorized: This promo does not belong to your restaurant.'
            ], 403);
        }

        $promo->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Promo deleted successfully'
        ]);
    }

    /**
     * Apply promo to cart (Customer).
     */
    public function applyPromo(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'code' => 'required|string',
            'restaurant_id' => 'required|integer|exists:restaurants,id',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation error',
                'errors' => $validator->errors()
            ], 422);
        }

        $code = strtoupper($request->code);
        $restaurantId = $request->restaurant_id;

        $promo = Promo::where('restaurant_id', $restaurantId)
            ->where('code', $code)
            ->first();

        if (!$promo) {
            return response()->json([
                'status' => 'error',
                'message' => 'Invalid promo code. This promo code does not exist or is not applicable to this restaurant.'
            ], 404);
        }

        if (!$promo->is_active) {
            return response()->json([
                'status' => 'error',
                'message' => 'This promo code is no longer active.'
            ], 422);
        }

        // Compute current subtotal from customer's cart
        $user = $request->user();
        $cartItems = $user->cartItems()
            ->with('menuItem')
            ->get();

        $subtotal = 0.00;
        foreach ($cartItems as $item) {
            if ($item->menuItem) {
                $subtotal += floatval($item->menuItem->price) * $item->quantity;
            }
        }

        if ($subtotal < floatval($promo->min_order_amount)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Minimum order amount of $' . number_format($promo->min_order_amount, 2) . ' is required to use this promo code.'
            ], 422);
        }

        // Calculate discount
        $discount = 0.00;
        if ($promo->discount_type === 'percentage') {
            $discount = $subtotal * (floatval($promo->discount_value) / 100);
        } else {
            $discount = floatval($promo->discount_value);
        }

        // Discount cannot exceed subtotal
        if ($discount > $subtotal) {
            $discount = $subtotal;
        }

        return response()->json([
            'status' => 'success',
            'message' => 'Promo code applied successfully!',
            'data' => [
                'code' => $promo->code,
                'discount_type' => $promo->discount_type,
                'discount_value' => floatval($promo->discount_value),
                'discount_amount' => round($discount, 2),
                'min_order_amount' => floatval($promo->min_order_amount),
            ]
        ]);
    }
}
