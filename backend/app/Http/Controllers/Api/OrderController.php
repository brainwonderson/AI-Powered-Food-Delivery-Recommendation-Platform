<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\OrderItem;
use App\Support\GeoDistance;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class OrderController extends Controller
{
    /**
     * Display a listing of the authenticated user's orders.
     */
    public function index(Request $request)
    {
        $orders = $request->user()
            ->orders()
            ->with(['restaurant', 'orderItems.menuItem', 'review'])
            ->orderBy('created_at', 'desc')
            ->get();

        return response()->json([
            'status' => 'success',
            'message' => 'Orders retrieved successfully',
            'data' => $orders
        ]);
    }

    /**
     * Store a newly created order (Checkout).
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'delivery_address' => 'required|string',
            'payment_method' => 'required|string|in:Cash on Delivery,Credit Card,E-Wallet',
            'promo_code' => 'nullable|string',
            'latitude' => 'required|numeric|between:-90,90',
            'longitude' => 'required|numeric|between:-180,180',
        ]);

        $user = $request->user();

        // Get the user's cart items
        $cartItems = $user->cartItems()
            ->with(['menuItem.restaurant'])
            ->get();

        if ($cartItems->isEmpty()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Your cart is empty. Cannot checkout.'
            ], 400);
        }

        // Compute pricing details from cart items
        $subtotal = 0.00;
        foreach ($cartItems as $item) {
            if ($item->menuItem) {
                $price = $item->menuItem->flash_sale_price ?? floatval($item->menuItem->price);
                $subtotal += $price * $item->quantity;
            }
        }

        // All cart items must be from the same restaurant (due to single restaurant policy)
        $firstItem = $cartItems->first();
        $restaurant = $firstItem->menuItem->restaurant;
        if (!$restaurant) {
            return response()->json([
                'status' => 'error',
                'message' => 'Invalid restaurant linkage for cart items.'
            ], 400);
        }

        if ($restaurant->latitude === null || $restaurant->longitude === null) {
            return response()->json([
                'status' => 'error',
                'message' => 'Restoran belum mengatur lokasi, jadi jarak dan ongkir belum dapat dihitung. Hubungi restoran untuk memperbarui lokasinya.'
            ], 422);
        }

        $restaurantId = $restaurant->id;

        // Apply promo code if provided
        $discountAmount = 0.00;
        $promoCode = null;

        if ($request->filled('promo_code')) {
            $code = strtoupper($request->promo_code);
            $promo = \App\Models\Promo::where('restaurant_id', $restaurantId)
                ->where('code', $code)
                ->where('is_active', true)
                ->first();

            if (!$promo) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Invalid or expired promo code.'
                ], 422);
            }

            if ($subtotal < floatval($promo->min_order_amount)) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Subtotal does not meet the minimum order amount of $' . number_format($promo->min_order_amount, 2) . ' for this promo code.'
                ], 422);
            }

            if ($promo->discount_type === 'percentage') {
                $discountAmount = $subtotal * (floatval($promo->discount_value) / 100);
            } else {
                $discountAmount = floatval($promo->discount_value);
            }

            if ($discountAmount > $subtotal) {
                $discountAmount = $subtotal;
            }

            $promoCode = $promo->code;
        }

        $deliveryDistance = GeoDistance::kilometers(
            (float) $validated['latitude'],
            (float) $validated['longitude'],
            (float) $restaurant->latitude,
            (float) $restaurant->longitude
        );
        $deliveryFee = 2.00 + ($deliveryDistance * 0.50);
        $grandTotal = $subtotal + $deliveryFee - $discountAmount;

        try {
            DB::beginTransaction();

            // Create Order
            $order = Order::create([
                'user_id' => $user->id,
                'restaurant_id' => $restaurantId,
                'delivery_address' => $request->delivery_address,
                'payment_method' => $request->payment_method,
                'promo_code' => $promoCode,
                'status' => 'pending',
                'subtotal' => round($subtotal, 2),
                'discount_amount' => round($discountAmount, 2),
                'delivery_fee' => round($deliveryFee, 2),
                'grand_total' => round($grandTotal, 2)
            ]);

            // Create Order Items
            foreach ($cartItems as $item) {
                $price = $item->menuItem->flash_sale_price ?? floatval($item->menuItem->price);
                OrderItem::create([
                    'order_id' => $order->id,
                    'menu_item_id' => $item->menu_item_id,
                    'quantity' => $item->quantity,
                    'price' => $price
                ]);
            }

            // Clear the user's cart
            $user->cartItems()->delete();

            DB::commit();

            // Notify Restaurant Owner
            try {
                \App\Models\Notification::create([
                    'user_id' => $restaurant->user_id,
                    'title' => 'Pesanan Baru Masuk',
                    'message' => "Ada pesanan baru #ORD{$order->id} dari {$user->name}.",
                    'type' => 'new_order',
                    'data' => [
                        'order_id' => $order->id
                    ]
                ]);
            } catch (\Exception $ne) {
                Log::error('Notification creation failed for new order: ' . $ne->getMessage());
            }

            // Load relations for response
            $order->load(['restaurant', 'orderItems.menuItem', 'review']);

            return response()->json([
                'status' => 'success',
                'message' => 'Order placed successfully',
                'data' => $order
            ], 201);

        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Checkout failure: ' . $e->getMessage(), ['exception' => $e]);
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to place order. Please try again.'
            ], 500);
        }
    }

    /**
     * Display the specified order.
     */
    public function show(Request $request, $id)
    {
        $order = $request->user()
            ->orders()
            ->with(['restaurant', 'orderItems.menuItem', 'review'])
            ->findOrFail($id);

        return response()->json([
            'status' => 'success',
            'message' => 'Order retrieved successfully',
            'data' => $order
        ]);
    }

    /**
     * Update the status of the specified order (for tracking simulation).
     */
    public function updateStatus(Request $request, $id)
    {
        $request->validate([
            'status' => 'required|string|in:pending,preparing,ready,on_delivery,completed,cancelled'
        ]);

        $order = Order::findOrFail($id);
        $order->status = $request->status;
        $order->save();

        // Notify Customer of order status update (US-044)
        try {
            $statusMessages = [
                'pending' => "Pesanan #ORD{$order->id} telah diterima restoran",
                'preparing' => "Pesanan sedang diproses",
                'ready' => "Pesanan telah siap dikirim",
                'on_delivery' => "Pesanan sedang dikirim",
                'completed' => "Pesanan telah selesai",
                'cancelled' => "Pesanan telah dibatalkan"
            ];

            $message = $statusMessages[$order->status] ?? "Status pesanan #ORD{$order->id} telah diperbarui menjadi {$order->status}.";

            \App\Models\Notification::create([
                'user_id' => $order->user_id,
                'title' => 'Status Pesanan Diperbarui',
                'message' => $message,
                'type' => 'order_status',
                'data' => [
                    'order_id' => $order->id,
                    'status' => $order->status
                ]
            ]);
        } catch (\Exception $ne) {
            Log::error('Notification creation failed for order status update: ' . $ne->getMessage());
        }

        return response()->json([
            'status' => 'success',
            'message' => 'Order status updated successfully',
            'data' => $order->load(['restaurant', 'orderItems.menuItem'])
        ]);
    }

    /**
     * Display a listing of orders placed at the seller's restaurant.
     */
    public function restaurantOrders(Request $request)
    {
        $user = $request->user();
        $restaurant = $user->restaurant;

        if (!$restaurant) {
            return response()->json([
                'status' => 'error',
                'message' => 'Restaurant not found for this seller'
            ], 404);
        }

        $orders = Order::where('restaurant_id', $restaurant->id)
            ->with(['user', 'orderItems.menuItem', 'review'])
            ->orderBy('created_at', 'desc')
            ->get();

        return response()->json([
            'status' => 'success',
            'message' => 'Restaurant orders retrieved successfully',
            'data' => $orders
        ]);
    }
}
