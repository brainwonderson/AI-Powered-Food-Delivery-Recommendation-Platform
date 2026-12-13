<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\MenuItem;
use App\Models\Order;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class RecommendationController extends Controller
{
    /**
     * Get personalized food recommendations for the authenticated user.
     */
    public function index(Request $request)
    {
        $user = $request->user();

        // Get completed orders of the user
        $orders = $user->orders()
            ->where('status', 'completed')
            ->with('orderItems.menuItem')
            ->get();

        // Extract ordered items
        $orderedItems = [];
        foreach ($orders as $order) {
            foreach ($order->orderItems as $item) {
                if ($item->menuItem) {
                    $orderedItems[] = $item->menuItem;
                }
            }
        }

        // If no orders yet, suggest popular dishes
        if (empty($orderedItems)) {
            $popularItems = MenuItem::whereIn('slug', [
                'ayam-geprek',
                'classic-smash-burger',
                'margherita-pizza'
            ])->get();

            // If not seeded yet, get any 3 items
            if ($popularItems->isEmpty()) {
                $popularItems = MenuItem::take(3)->get();
            }

            return response()->json([
                'status' => 'success',
                'has_history' => false,
                'preference_text' => 'Anda baru memulai! Coba pesan hidangan favorit Anda untuk melatih AI.',
                'recommendations' => $popularItems
            ]);
        }

        // Count frequency of ordered items
        $itemCounts = [];
        foreach ($orderedItems as $item) {
            $name = strtolower($item->name);
            if (!isset($itemCounts[$name])) {
                $itemCounts[$name] = [
                    'item' => $item,
                    'count' => 0
                ];
            }
            $itemCounts[$name]['count']++;
        }

        // Sort by count descending
        uasort($itemCounts, function ($a, $b) {
            return $b['count'] <=> $a['count'];
        });

        // Get the most frequent item
        $favoriteItemData = reset($itemCounts);
        $favoriteItem = $favoriteItemData['item'];
        $favoriteName = strtolower($favoriteItem->name);

        $preferenceText = "Anda sering membeli " . $favoriteItem->name . ".";
        
        $recommendations = collect();

        // Specific matching logic based on favorite item
        if (Str::contains($favoriteName, ['ayam', 'geprek', 'chicken'])) {
            // Find other chicken/ayam dishes
            $recommendations = MenuItem::where(function ($query) {
                $query->where('name', 'like', '%ayam%')
                      ->orWhere('name', 'like', '%chicken%')
                      ->orWhere('name', 'like', '%katsu%');
            })
            ->where('name', 'not like', '%geprek%') // exclude what they bought if possible
            ->where('is_available', true)
            ->orderByRaw('case when restaurant_id = ? then 0 else 1 end', [$favoriteItem->restaurant_id])
            ->take(3)
            ->get();
        } elseif (Str::contains($favoriteName, ['burger', 'fries'])) {
            // Find other burger/western dishes
            $recommendations = MenuItem::where(function ($query) {
                $query->where('name', 'like', '%burger%')
                      ->orWhere('name', 'like', '%fries%')
                      ->orWhere('name', 'like', '%quesadilla%');
            })
            ->where('name', '!=', $favoriteItem->name)
            ->where('is_available', true)
            ->orderByRaw('case when restaurant_id = ? then 0 else 1 end', [$favoriteItem->restaurant_id])
            ->take(3)
            ->get();
        } elseif (Str::contains($favoriteName, ['sushi', 'nigiri', 'tuna', 'salmon'])) {
            // Find other Japanese dishes
            $recommendations = MenuItem::where(function ($query) {
                $query->where('name', 'like', '%roll%')
                      ->orWhere('name', 'like', '%nigiri%')
                      ->orWhere('name', 'like', '%sushi%')
                      ->orWhere('name', 'like', '%dim sum%');
            })
            ->where('name', '!=', $favoriteItem->name)
            ->where('is_available', true)
            ->orderByRaw('case when restaurant_id = ? then 0 else 1 end', [$favoriteItem->restaurant_id])
            ->take(3)
            ->get();
        } elseif (Str::contains($favoriteName, ['pizza', 'pepperoni', 'margherita'])) {
            // Find other Pizza/Italian dishes
            $recommendations = MenuItem::where(function ($query) {
                $query->where('name', 'like', '%pizza%')
                      ->orWhere('name', 'like', '%pepperoni%')
                      ->orWhere('name', 'like', '%masala%');
            })
            ->where('name', '!=', $favoriteItem->name)
            ->where('is_available', true)
            ->orderByRaw('case when restaurant_id = ? then 0 else 1 end', [$favoriteItem->restaurant_id])
            ->take(3)
            ->get();
        }

        // Fallback recommendations if none found
        if ($recommendations->count() < 3) {
            $excludeIds = [$favoriteItem->id];
            foreach ($recommendations as $rec) {
                $excludeIds[] = $rec->id;
            }

            // Fill up with items from same category
            $fillers = MenuItem::where('category', $favoriteItem->category)
                ->whereNotIn('id', $excludeIds)
                ->where('is_available', true)
                ->take(3 - $recommendations->count())
                ->get();

            $recommendations = $recommendations->concat($fillers);
        }

        // Ultimate fallback: return any other 3 items
        if ($recommendations->count() < 3) {
            $excludeIds = [$favoriteItem->id];
            foreach ($recommendations as $rec) {
                $excludeIds[] = $rec->id;
            }
            $fillers = MenuItem::whereNotIn('id', $excludeIds)
                ->where('is_available', true)
                ->take(3 - $recommendations->count())
                ->get();
            $recommendations = $recommendations->concat($fillers);
        }

        return response()->json([
            'status' => 'success',
            'has_history' => true,
            'preference_text' => $preferenceText,
            'recommendations' => $recommendations->values()
        ]);
    }
}
