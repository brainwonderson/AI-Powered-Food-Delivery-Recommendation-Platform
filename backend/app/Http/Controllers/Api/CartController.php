<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CartItem;
use App\Models\MenuItem;
use App\Support\GeoDistance;
use Illuminate\Http\Request;

class CartController extends Controller
{
    /**
     * Display a listing of the authenticated user's cart items with pricing summary.
     */
    public function index(Request $request)
    {
        $validated = $request->validate([
            'latitude' => 'required_with:longitude|numeric|between:-90,90',
            'longitude' => 'required_with:latitude|numeric|between:-180,180',
        ]);

        $cartItems = $request->user()
            ->cartItems()
            ->with(['menuItem.restaurant'])
            ->get();

        $subtotal = 0.00;
        $totalQuantity = 0;
        $deliveryFee = 0.00;
        $deliveryDistance = null;

        if ($cartItems->count() > 0) {
            $deliveryFee = null;
            foreach ($cartItems as $item) {
                if ($item->menuItem) {
                    $price = $item->menuItem->flash_sale_price ?? floatval($item->menuItem->price);
                    $subtotal += $price * $item->quantity;
                    $totalQuantity += $item->quantity;
                }
            }

            $firstItem = $cartItems->first();
            if (
                $firstItem
                && $firstItem->menuItem
                && $firstItem->menuItem->restaurant
                && isset($validated['latitude'], $validated['longitude'])
                && $firstItem->menuItem->restaurant->latitude !== null
                && $firstItem->menuItem->restaurant->longitude !== null
            ) {
                $restaurant = $firstItem->menuItem->restaurant;
                $deliveryDistance = GeoDistance::kilometers(
                    (float) $validated['latitude'],
                    (float) $validated['longitude'],
                    (float) $restaurant->latitude,
                    (float) $restaurant->longitude
                );
                $deliveryFee = 2.00 + ($deliveryDistance * 0.50);
            }
        }

        $grandTotal = $deliveryFee === null ? null : $subtotal + $deliveryFee;

        return response()->json([
            'status' => 'success',
            'message' => 'Cart retrieved successfully',
            'data' => [
                'items' => $cartItems,
                'summary' => [
                    'subtotal' => round($subtotal, 2),
                    'delivery_fee' => $deliveryFee === null ? null : round($deliveryFee, 2),
                    'grand_total' => $grandTotal === null ? null : round($grandTotal, 2),
                    'total_quantity' => $totalQuantity,
                    'delivery_distance_km' => $deliveryDistance === null ? null : round($deliveryDistance, 1),
                ]
            ]
        ]);
    }

    /**
     * Store a newly created cart item or increment its quantity.
     */
    public function store(Request $request)
    {
        $request->validate([
            'menu_item_id' => 'required|integer|exists:menu_items,id',
            'quantity' => 'nullable|integer|min:1',
            'clear_cart' => 'nullable|boolean',
        ]);

        $user = $request->user();
        $itemId = $request->menu_item_id;
        $qty = $request->input('quantity', 1);
        $clearCart = $request->input('clear_cart', false);

        $menuItem = MenuItem::with('restaurant')->findOrFail($itemId);

        // Check if clearing cart is requested
        if ($clearCart) {
            $user->cartItems()->delete();
        } else {
            // Check if cart is not empty and verify single restaurant policy
            $firstCartItem = $user->cartItems()->first();
            if ($firstCartItem && $firstCartItem->menuItem) {
                $existingRestaurantId = $firstCartItem->menuItem->restaurant_id;
                
                if ($existingRestaurantId !== $menuItem->restaurant_id) {
                    $existingRestaurant = $firstCartItem->menuItem->restaurant;
                    
                    return response()->json([
                        'status' => 'conflict',
                        'message' => 'Your cart contains items from a different restaurant.',
                        'data' => [
                            'current_restaurant' => [
                                'id' => $existingRestaurant->id,
                                'name' => $existingRestaurant->name,
                            ],
                            'new_restaurant' => [
                                'id' => $menuItem->restaurant->id,
                                'name' => $menuItem->restaurant->name,
                            ]
                        ]
                    ], 422);
                }
            }
        }

        // Add or update the cart item
        $cartItem = $user->cartItems()->where('menu_item_id', $itemId)->first();

        if ($cartItem) {
            $cartItem->quantity += $qty;
            $cartItem->save();
        } else {
            $cartItem = CartItem::create([
                'user_id' => $user->id,
                'menu_item_id' => $itemId,
                'quantity' => $qty,
            ]);
        }

        return response()->json([
            'status' => 'success',
            'message' => 'Item added to cart successfully',
            'data' => $cartItem
        ]);
    }

    /**
     * Update the quantity of a specific cart item.
     */
    public function update(Request $request, $id)
    {
        $request->validate([
            'quantity' => 'required|integer',
        ]);

        $cartItem = $request->user()->cartItems()->findOrFail($id);
        $qty = intval($request->quantity);

        if ($qty <= 0) {
            $cartItem->delete();
            return response()->json([
                'status' => 'success',
                'message' => 'Item removed from cart successfully',
            ]);
        }

        $cartItem->quantity = $qty;
        $cartItem->save();

        return response()->json([
            'status' => 'success',
            'message' => 'Cart updated successfully',
            'data' => $cartItem
        ]);
    }

    /**
     * Remove a specific item from the cart.
     */
    public function destroy(Request $request, $id)
    {
        $cartItem = $request->user()->cartItems()->findOrFail($id);
        $cartItem->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Item removed from cart successfully',
        ]);
    }

    /**
     * Clear the entire cart.
     */
    public function clear(Request $request)
    {
        $request->user()->cartItems()->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Cart cleared successfully',
        ]);
    }
}
