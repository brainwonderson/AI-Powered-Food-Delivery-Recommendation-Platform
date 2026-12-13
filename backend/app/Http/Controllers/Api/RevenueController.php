<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Restaurant;
use App\Models\RestaurantPayout;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class RevenueController extends Controller
{
    private const PLATFORM_COMMISSION_RATE = 0.10;

    public function restaurantSummary(Request $request)
    {
        $restaurant = $request->user()->restaurant;

        if (!$restaurant) {
            return response()->json([
                'status' => 'error',
                'message' => 'Restaurant not found for this seller',
            ], 404);
        }

        $sales = $this->salesByRestaurant($restaurant->id)->first();
        $paidOut = (float) RestaurantPayout::where('restaurant_id', $restaurant->id)->sum('amount');

        $summary = $this->formatSummary($sales, $paidOut);

        return response()->json([
            'status' => 'success',
            'data' => $summary,
        ]);
    }

    public function adminSummary()
    {
        $sales = $this->salesByRestaurant();
        $payouts = RestaurantPayout::query()
            ->select('restaurant_id')
            ->selectRaw('SUM(amount) as paid_out')
            ->groupBy('restaurant_id')
            ->pluck('paid_out', 'restaurant_id');

        $restaurants = Restaurant::orderBy('name')->get()->map(function ($restaurant) use ($sales, $payouts) {
            $row = $sales->get($restaurant->id);
            $summary = $this->formatSummary($row, (float) ($payouts[$restaurant->id] ?? 0));

            return array_merge([
                'id' => $restaurant->id,
                'name' => $restaurant->name,
            ], $summary);
        });

        $summaryFields = [
            'gross_sales',
            'discounts',
            'completed_orders',
            'platform_commission',
            'restaurant_earnings',
            'paid_out',
            'pending_payout',
        ];
        $totals = array_fill_keys($summaryFields, 0);

        foreach ($restaurants as $restaurant) {
            foreach ($summaryFields as $field) {
                $totals[$field] += $restaurant[$field];
            }
        }

        foreach ($totals as $field => $value) {
            $totals[$field] = round($value, 2);
        }

        return response()->json([
            'status' => 'success',
            'data' => [
                'summary' => $totals,
                'restaurants' => $restaurants,
            ],
        ]);
    }

    public function recordPayout(Request $request, $restaurantId)
    {
        $validated = $request->validate([
            'amount' => 'required|numeric|decimal:0,2|min:0.01|max:9999999999.99',
            'reference' => 'nullable|string|max:255',
        ]);

        $payout = DB::transaction(function () use ($request, $restaurantId, $validated) {
            $restaurant = Restaurant::whereKey($restaurantId)->lockForUpdate()->firstOrFail();
            $sales = $this->salesByRestaurant($restaurant->id)->first();
            $paidOut = (float) RestaurantPayout::where('restaurant_id', $restaurant->id)->sum('amount');
            $summary = $this->formatSummary($sales, $paidOut);
            $amountInCents = (int) round((float) $validated['amount'] * 100);
            $pendingInCents = (int) round($summary['pending_payout'] * 100);

            if ($amountInCents > $pendingInCents) {
                abort(response()->json([
                    'status' => 'error',
                    'message' => 'Payout amount cannot exceed the restaurant balance awaiting payout.',
                ], 422));
            }

            return RestaurantPayout::create([
                'restaurant_id' => $restaurant->id,
                'recorded_by' => $request->user()->id,
                'amount' => $validated['amount'],
                'reference' => $validated['reference'] ?? null,
                'paid_at' => now(),
            ]);
        });

        return response()->json([
            'status' => 'success',
            'message' => 'Restaurant payout recorded successfully.',
            'data' => $payout,
        ], 201);
    }

    private function salesByRestaurant($restaurantId = null)
    {
        $query = DB::table('orders')
            ->where('status', 'completed')
            ->select('restaurant_id')
            ->selectRaw('COUNT(*) as completed_orders')
            ->selectRaw('SUM(subtotal) as gross_sales')
            ->selectRaw('SUM(discount_amount) as discounts')
            ->selectRaw('SUM(ROUND(subtotal * ?, 2)) as platform_commission', [self::PLATFORM_COMMISSION_RATE])
            ->selectRaw(
                'SUM(CASE WHEN subtotal - discount_amount - ROUND(subtotal * ?, 2) > 0 THEN ROUND(subtotal - discount_amount - ROUND(subtotal * ?, 2), 2) ELSE 0 END) as restaurant_earnings',
                [self::PLATFORM_COMMISSION_RATE, self::PLATFORM_COMMISSION_RATE]
            )
            ->groupBy('restaurant_id');

        if ($restaurantId !== null) {
            $query->where('restaurant_id', $restaurantId);
        }

        $rows = $query->get();

        return $restaurantId === null ? $rows->keyBy('restaurant_id') : $rows;
    }

    private function formatSummary($sales, float $paidOut): array
    {
        $earnings = round((float) ($sales->restaurant_earnings ?? 0), 2);
        $paidOut = round($paidOut, 2);

        return [
            'gross_sales' => round((float) ($sales->gross_sales ?? 0), 2),
            'discounts' => round((float) ($sales->discounts ?? 0), 2),
            'completed_orders' => (int) ($sales->completed_orders ?? 0),
            'platform_commission' => round((float) ($sales->platform_commission ?? 0), 2),
            'restaurant_earnings' => $earnings,
            'paid_out' => $paidOut,
            'pending_payout' => round(max($earnings - $paidOut, 0), 2),
        ];
    }
}
