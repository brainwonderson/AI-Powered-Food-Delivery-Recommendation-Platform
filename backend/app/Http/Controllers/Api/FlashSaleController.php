<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\FlashSale;
use App\Models\MenuItem;
use Illuminate\Http\Request;

class FlashSaleController extends Controller
{
    /**
     * Display a listing of the restaurant's flash sales.
     */
    public function index(Request $request)
    {
        $user = $request->user();
        $restaurant = $user->restaurant;

        if (!$restaurant) {
            return response()->json([
                'status' => 'error',
                'message' => 'No restaurant associated with this user.'
            ], 403);
        }

        $flashSales = FlashSale::where('restaurant_id', $restaurant->id)
            ->with('menuItem')
            ->orderBy('id', 'desc')
            ->get();

        return response()->json([
            'status' => 'success',
            'data' => $flashSales
        ]);
    }

    /**
     * Submit a new flash sale.
     */
    public function store(Request $request)
    {
        $user = $request->user();
        $restaurant = $user->restaurant;

        if (!$restaurant) {
            return response()->json([
                'status' => 'error',
                'message' => 'No restaurant associated with this user.'
            ], 403);
        }

        $request->validate([
            'menu_item_id' => 'required|exists:menu_items,id',
            'flash_sale_price' => 'required|numeric|min:0.01',
            'start_time' => 'required|date',
            'end_time' => 'required|date|after:start_time',
        ]);

        $menuItem = MenuItem::find($request->menu_item_id);

        if ($menuItem->restaurant_id !== $restaurant->id) {
            return response()->json([
                'status' => 'error',
                'message' => 'The selected menu item does not belong to your restaurant.'
            ], 422);
        }

        if (floatval($request->flash_sale_price) >= floatval($menuItem->price)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Flash sale price must be less than the regular menu price ($' . number_format($menuItem->price, 2) . ').'
            ], 422);
        }

        $flashSale = FlashSale::create([
            'restaurant_id' => $restaurant->id,
            'menu_item_id' => $request->menu_item_id,
            'flash_sale_price' => floatval($request->flash_sale_price),
            'start_time' => $request->start_time,
            'end_time' => $request->end_time,
            'status' => 'pending' // Defaults to pending for approval flow
        ]);

        $flashSale->load('menuItem');

        return response()->json([
            'status' => 'success',
            'message' => 'Flash sale submitted successfully!',
            'data' => $flashSale
        ], 201);
    }

    /**
     * Update an existing flash sale.
     */
    public function update(Request $request, $id)
    {
        $user = $request->user();
        $restaurant = $user->restaurant;

        if (!$restaurant) {
            return response()->json([
                'status' => 'error',
                'message' => 'No restaurant associated with this user.'
            ], 403);
        }

        $flashSale = FlashSale::find($id);

        if (!$flashSale || $flashSale->restaurant_id !== $restaurant->id) {
            return response()->json([
                'status' => 'error',
                'message' => 'Flash sale not found.'
            ], 404);
        }

        $request->validate([
            'menu_item_id' => 'required|exists:menu_items,id',
            'flash_sale_price' => 'required|numeric|min:0.01',
            'start_time' => 'required|date',
            'end_time' => 'required|date|after:start_time',
        ]);

        $menuItem = MenuItem::find($request->menu_item_id);

        if ($menuItem->restaurant_id !== $restaurant->id) {
            return response()->json([
                'status' => 'error',
                'message' => 'The selected menu item does not belong to your restaurant.'
            ], 422);
        }

        if (floatval($request->flash_sale_price) >= floatval($menuItem->price)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Flash sale price must be less than the regular menu price ($' . number_format($menuItem->price, 2) . ').'
            ], 422);
        }

        $flashSale->update([
            'menu_item_id' => $request->menu_item_id,
            'flash_sale_price' => floatval($request->flash_sale_price),
            'start_time' => $request->start_time,
            'end_time' => $request->end_time,
            'status' => 'pending' // Reset to pending for approval upon modification
        ]);

        $flashSale->load('menuItem');

        return response()->json([
            'status' => 'success',
            'message' => 'Flash sale updated successfully!',
            'data' => $flashSale
        ]);
    }

    /**
     * Delete an existing flash sale.
     */
    public function destroy(Request $request, $id)
    {
        $user = $request->user();
        $restaurant = $user->restaurant;

        if (!$restaurant) {
            return response()->json([
                'status' => 'error',
                'message' => 'No restaurant associated with this user.'
            ], 403);
        }

        $flashSale = FlashSale::find($id);

        if (!$flashSale || $flashSale->restaurant_id !== $restaurant->id) {
            return response()->json([
                'status' => 'error',
                'message' => 'Flash sale not found.'
            ], 404);
        }

        $flashSale->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Flash sale deleted successfully!'
        ]);
    }
}
