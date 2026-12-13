<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\MenuItem;
use App\Models\OrderItem;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class TrendingController extends Controller
{
    /**
     * Get the top trending food items based on overall order frequency.
     */
    public function index(Request $request)
    {
        // Aggregate completed orders to find top ordered menu items
        $trendingItems = OrderItem::select('menu_item_id', DB::raw('SUM(quantity) as total_qty'))
            ->join('orders', 'order_items.order_id', '=', 'orders.id')
            ->where('orders.status', 'completed')
            ->groupBy('menu_item_id')
            ->orderBy('total_qty', 'desc')
            ->with(['menuItem.restaurant'])
            ->take(5)
            ->get()
            ->map(function ($item) {
                return $item->menuItem;
            })
            ->filter() // filter out nulls if a dish was deleted
            ->values();

        // Fallback: If not enough completed orders, return default trending dishes
        if ($trendingItems->count() < 3) {
            // Curate a set of popular dishes across different restaurants
            $trendingItems = MenuItem::whereIn('slug', [
                'classic-smash-burger',
                'margherita-pizza',
                'ayam-geprek',
                'spicy-tuna-roll',
                'chicken-tikka-masala'
            ])
            ->with('restaurant')
            ->take(5)
            ->get();

            // Ultimate fallback in case the database is completely empty
            if ($trendingItems->isEmpty()) {
                $trendingItems = MenuItem::with('restaurant')->take(5)->get();
            }
        }

        return response()->json([
            'status' => 'success',
            'data' => $trendingItems
        ]);
    }
}
