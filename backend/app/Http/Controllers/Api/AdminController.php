<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\Restaurant;
use App\Models\Banner;
use App\Models\FlashSale;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Review;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class AdminController extends Controller
{
    /**
     * US-031: List all restaurants.
     */
    public function listRestaurants()
    {
        $restaurants = Restaurant::with('owner')->get();
        return response()->json([
            'status' => 'success',
            'data' => $restaurants
        ]);
    }

    /**
     * US-031: Update restaurant status (Active/Offline).
     */
    public function updateRestaurantStatus(Request $request, $id)
    {
        $request->validate([
            'is_active' => 'required|boolean'
        ]);

        $restaurant = Restaurant::findOrFail($id);
        $restaurant->update([
            'is_active' => $request->is_active
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Restaurant status updated successfully.',
            'data' => $restaurant
        ]);
    }

    /**
     * US-031: Delete restaurant.
     */
    public function deleteRestaurant($id)
    {
        $restaurant = Restaurant::findOrFail($id);
        $restaurant->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Restaurant deleted successfully.'
        ]);
    }

    /**
     * US-032: List all customers.
     */
    public function listCustomers()
    {
        $customers = User::where('role', 'customer')->get();
        return response()->json([
            'status' => 'success',
            'data' => $customers
        ]);
    }

    /**
     * US-032: Delete customer account.
     */
    public function deleteCustomer($id)
    {
        $customer = User::where('role', 'customer')->findOrFail($id);
        $customer->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Customer account deleted successfully.'
        ]);
    }

    /**
     * US-033: List all banners.
     */
    public function listBanners()
    {
        $banners = Banner::orderBy('id', 'desc')->get();
        return response()->json([
            'status' => 'success',
            'data' => $banners
        ]);
    }

    /**
     * US-033: Create banner promotion.
     */
    public function storeBanner(Request $request)
    {
        $request->validate([
            'title' => 'nullable|string|max:200',
            'image' => 'nullable|image|max:10240', // 10MB limit
            'image_url' => 'nullable|string|max:500',
            'link_url' => 'nullable|string|max:500',
            'is_active' => 'required|boolean'
        ]);

        $imageUrl = null;
        if ($request->hasFile('image')) {
            $path = $request->file('image')->store('banners', 'public');
            $imageUrl = asset('storage/' . $path);
        } else {
            $imageUrl = $request->input('image_url');
        }

        if (!$imageUrl) {
            return response()->json([
                'status' => 'error',
                'message' => 'An image file upload or external image URL is required.'
            ], 422);
        }

        $banner = Banner::create([
            'title' => $request->title,
            'image_url' => $imageUrl,
            'link_url' => $request->link_url,
            'is_active' => $request->is_active
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Promo banner created successfully.',
            'data' => $banner
        ], 201);
    }

    /**
     * US-033: Update banner promotion.
     */
    public function updateBanner(Request $request, $id)
    {
        $banner = Banner::findOrFail($id);

        $request->validate([
            'title' => 'nullable|string|max:200',
            'image' => 'nullable|image|max:10240',
            'image_url' => 'nullable|string|max:500',
            'link_url' => 'nullable|string|max:500',
            'is_active' => 'required|boolean'
        ]);

        $imageUrl = $banner->image_url;
        if ($request->hasFile('image')) {
            $path = $request->file('image')->store('banners', 'public');
            $imageUrl = asset('storage/' . $path);
        } elseif ($request->has('image_url')) {
            $imageUrl = $request->input('image_url');
        }

        $banner->update([
            'title' => $request->title,
            'image_url' => $imageUrl,
            'link_url' => $request->link_url,
            'is_active' => $request->is_active
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Promo banner updated successfully.',
            'data' => $banner
        ]);
    }

    /**
     * US-033: Delete banner.
     */
    public function deleteBanner($id)
    {
        $banner = Banner::findOrFail($id);
        $banner->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Promo banner deleted successfully.'
        ]);
    }

    /**
     * Public Banners: list only active banners for customer dashboard promotion slides.
     */
    public function publicBanners()
    {
        $banners = Banner::where('is_active', true)->get();
        return response()->json([
            'status' => 'success',
            'data' => $banners
        ]);
    }

    /**
     * US-036: List all flash sales.
     */
    public function listFlashSales()
    {
        $flashSales = FlashSale::with(['restaurant', 'menuItem'])->orderBy('id', 'desc')->get();
        return response()->json([
            'status' => 'success',
            'data' => $flashSales
        ]);
    }

    /**
     * US-036: Approve or Reject a flash sale.
     */
    public function updateFlashSaleStatus(Request $request, $id)
    {
        $request->validate([
            'status' => 'required|string|in:approved,rejected,pending'
        ]);

        $flashSale = FlashSale::findOrFail($id);
        $flashSale->update([
            'status' => $request->status
        ]);

        $flashSale->load(['restaurant', 'menuItem']);

        return response()->json([
            'status' => 'success',
            'message' => 'Flash sale status updated successfully.',
            'data' => $flashSale
        ]);
    }

    /**
     * US-038: Retrieve system-wide stats and graphs for the admin dashboard.
     */
    public function getDashboardStats()
    {
        $totalOrders = Order::count();
        $totalRevenue = Order::where('status', 'completed')->sum('grand_total');
        $activeRestaurants = Restaurant::where('is_active', true)->count();
        $activeCustomers = User::where('role', 'customer')->count();

        // Order status distribution
        $statusCounts = Order::select('status', DB::raw('count(*) as count'))
            ->groupBy('status')
            ->get()
            ->pluck('count', 'status')
            ->toArray();

        // Normalize status counts with zero defaults
        $normalizedStatuses = [
            'pending' => $statusCounts['pending'] ?? 0,
            'preparing' => $statusCounts['preparing'] ?? 0,
            'ready' => $statusCounts['ready'] ?? 0,
            'on_delivery' => $statusCounts['on_delivery'] ?? 0,
            'completed' => $statusCounts['completed'] ?? 0,
            'cancelled' => $statusCounts['cancelled'] ?? 0,
        ];

        // Sales and orders trend over the last 7 days
        $salesTrend = [];
        for ($i = 6; $i >= 0; $i--) {
            $day = Carbon::today()->subDays($i);
            $formattedDate = $day->format('Y-m-d');
            $label = $day->isoFormat('ddd, MMM D'); // Format: Sat, Aug 15
            
            $ordersCount = Order::whereDate('created_at', $formattedDate)->count();
            $revenue = Order::whereDate('created_at', $formattedDate)
                ->where('status', 'completed')
                ->sum('grand_total');

            $salesTrend[] = [
                'date' => $formattedDate,
                'label' => $label,
                'orders_count' => $ordersCount,
                'revenue' => round(floatval($revenue), 2)
            ];
        }

        // Top 5 restaurants by completed sales revenue
        $topRestaurants = Restaurant::select('restaurants.id', 'restaurants.name', 'restaurants.category', 'restaurants.image_url')
            ->selectRaw('COALESCE(SUM(orders.grand_total), 0) as total_sales')
            ->selectRaw('COUNT(orders.id) as orders_count')
            ->join('orders', 'orders.restaurant_id', '=', 'restaurants.id')
            ->where('orders.status', 'completed')
            ->groupBy('restaurants.id', 'restaurants.name', 'restaurants.category', 'restaurants.image_url')
            ->orderBy('total_sales', 'desc')
            ->limit(5)
            ->get();

        // Top 5 best selling items
        $bestSellers = OrderItem::select('menu_items.id', 'menu_items.name', 'menu_items.price')
            ->selectRaw('SUM(order_items.quantity) as total_qty')
            ->selectRaw('SUM(order_items.quantity * order_items.price) as total_sales')
            ->join('menu_items', 'menu_items.id', '=', 'order_items.menu_item_id')
            ->join('orders', 'orders.id', '=', 'order_items.order_id')
            ->where('orders.status', 'completed')
            ->groupBy('menu_items.id', 'menu_items.name', 'menu_items.price')
            ->orderBy('total_qty', 'desc')
            ->limit(5)
            ->get();

        // Recent activity: latest 5 orders
        $recentOrders = Order::with(['user', 'restaurant'])
            ->orderBy('created_at', 'desc')
            ->limit(5)
            ->get();

        return response()->json([
            'status' => 'success',
            'data' => [
                'metrics' => [
                    'total_revenue' => round(floatval($totalRevenue), 2),
                    'total_orders' => $totalOrders,
                    'active_restaurants' => $activeRestaurants,
                    'active_customers' => $activeCustomers,
                ],
                'status_distribution' => $normalizedStatuses,
                'sales_trend' => $salesTrend,
                'top_restaurants' => $topRestaurants,
                'best_sellers' => $bestSellers,
                'recent_orders' => $recentOrders
            ]
        ]);
    }

    /**
     * US-037: List all orders in the system with filter capabilities.
     */
    public function listOrders(Request $request)
    {
        $query = Order::with(['user', 'restaurant', 'orderItems.menuItem', 'review']);

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        if ($request->filled('restaurant_id')) {
            $query->where('restaurant_id', $request->restaurant_id);
        }

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('id', $search)
                  ->orWhereHas('user', function ($uq) use ($search) {
                      $uq->where('name', 'like', "%{$search}%");
                  })
                  ->orWhereHas('restaurant', function ($rq) use ($search) {
                      $rq->where('name', 'like', "%{$search}%");
                  });
            });
        }

        $orders = $query->orderBy('created_at', 'desc')->get();

        return response()->json([
            'status' => 'success',
            'data' => $orders
        ]);
    }

    /**
     * US-037: Admin override order status (e.g. cancellation).
     */
    public function updateOrderStatus(Request $request, $id)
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
            \Illuminate\Support\Facades\Log::error('Notification creation failed for admin order status update: ' . $ne->getMessage());
        }

        return response()->json([
            'status' => 'success',
            'message' => 'Order status updated successfully by Admin.',
            'data' => $order->load(['user', 'restaurant', 'orderItems.menuItem', 'review'])
        ]);
    }

    /**
     * US-039: Generate detailed reports based on filters.
     */
    public function getReports(Request $request)
    {
        $request->validate([
            'start_date' => 'nullable|date',
            'end_date' => 'nullable|date',
            'restaurant_id' => 'nullable|integer',
        ]);

        // Default: beginning of current month to today
        $startDate = $request->filled('start_date') 
            ? Carbon::parse($request->start_date)->startOfDay() 
            : Carbon::now()->startOfMonth()->startOfDay();

        $endDate = $request->filled('end_date') 
            ? Carbon::parse($request->end_date)->endOfDay() 
            : Carbon::now()->endOfDay();

        // 1. Gather global stats matching filters
        $orderQuery = Order::whereBetween('created_at', [$startDate, $endDate]);
        
        if ($request->filled('restaurant_id')) {
            $orderQuery->where('restaurant_id', $request->restaurant_id);
        }

        // Clone queries to calculate various metrics
        $completedQuery = (clone $orderQuery)->where('status', 'completed');
        $cancelledQuery = (clone $orderQuery)->where('status', 'cancelled');

        $totalCompleted = $completedQuery->count();
        $totalCancelled = $cancelledQuery->count();
        $totalOrdersCount = $orderQuery->count();

        // Compute sales metrics
        $subtotalAmount = floatval($completedQuery->sum('subtotal'));
        $deliveryFeeAmount = floatval($completedQuery->sum('delivery_fee'));
        $discountAmount = floatval($completedQuery->sum('discount_amount'));
        $grandTotalAmount = floatval($completedQuery->sum('grand_total'));

        // Round commission per completed order to match the amount booked for each sale.
        $commissionAmount = round(floatval($completedQuery->sum(DB::raw('ROUND(subtotal * 0.10, 2)'))), 2);
        
        $avgOrderValue = $totalCompleted > 0 ? round($grandTotalAmount / $totalCompleted, 2) : 0;

        // 2. Aggregate data by Date (Daily Performance)
        $dailyData = DB::table('orders')
            ->select(DB::raw('DATE(created_at) as order_date'))
            ->selectRaw('COUNT(*) as total_orders')
            ->selectRaw('SUM(CASE WHEN status = "completed" THEN 1 ELSE 0 END) as completed_orders')
            ->selectRaw('SUM(CASE WHEN status = "completed" THEN subtotal ELSE 0 END) as gross_sales')
            ->selectRaw('SUM(CASE WHEN status = "completed" THEN discount_amount ELSE 0 END) as discounts')
            ->selectRaw('SUM(CASE WHEN status = "completed" THEN ROUND(subtotal * 0.10, 2) ELSE 0 END) as commission')
            ->selectRaw('SUM(CASE WHEN status = "completed" THEN delivery_fee ELSE 0 END) as delivery_fees')
            ->selectRaw('SUM(CASE WHEN status = "completed" THEN grand_total ELSE 0 END) as total_revenue')
            ->whereBetween('created_at', [$startDate, $endDate]);

        if ($request->filled('restaurant_id')) {
            $dailyData->where('restaurant_id', $request->restaurant_id);
        }

        $dailyBreakdown = $dailyData->groupBy(DB::raw('DATE(created_at)'))
            ->orderBy('order_date', 'asc')
            ->get()
            ->map(function ($row) {
                $row->commission = round(floatval($row->commission), 2);
                $row->net_sales = round(floatval($row->gross_sales) - floatval($row->discounts) - $row->commission, 2);
                return $row;
            });

        // 3. Aggregate data by Restaurant Summary
        $restaurantData = DB::table('orders')
            ->join('restaurants', 'restaurants.id', '=', 'orders.restaurant_id')
            ->select('restaurants.id', 'restaurants.name', 'restaurants.category')
            ->selectRaw('COUNT(orders.id) as total_orders')
            ->selectRaw('SUM(CASE WHEN orders.status = "completed" THEN 1 ELSE 0 END) as completed_orders')
            ->selectRaw('SUM(CASE WHEN orders.status = "completed" THEN orders.subtotal ELSE 0 END) as gross_sales')
            ->selectRaw('SUM(CASE WHEN orders.status = "completed" THEN orders.discount_amount ELSE 0 END) as discounts')
            ->selectRaw('SUM(CASE WHEN orders.status = "completed" THEN ROUND(orders.subtotal * 0.10, 2) ELSE 0 END) as commission')
            ->selectRaw('SUM(CASE WHEN orders.status = "completed" THEN orders.grand_total ELSE 0 END) as total_revenue')
            ->whereBetween('orders.created_at', [$startDate, $endDate]);

        if ($request->filled('restaurant_id')) {
            $restaurantData->where('orders.restaurant_id', $request->restaurant_id);
        }

        $restaurantBreakdown = $restaurantData->groupBy('restaurants.id', 'restaurants.name', 'restaurants.category')
            ->orderBy('total_revenue', 'desc')
            ->get()
            ->map(function ($row) {
                $row->commission = round(floatval($row->commission), 2);
                $row->net_sales = round(floatval($row->gross_sales) - floatval($row->discounts) - $row->commission, 2);
                return $row;
            });

        return response()->json([
            'status' => 'success',
            'data' => [
                'filters' => [
                    'start_date' => $startDate->toDateString(),
                    'end_date' => $endDate->toDateString(),
                ],
                'summary' => [
                    'total_orders' => $totalOrdersCount,
                    'completed_orders' => $totalCompleted,
                    'cancelled_orders' => $totalCancelled,
                    'gross_sales' => round($subtotalAmount, 2),
                    'discounts' => round($discountAmount, 2),
                    'delivery_fees' => round($deliveryFeeAmount, 2),
                    'net_sales' => round($subtotalAmount - $discountAmount - $commissionAmount, 2),
                    'total_revenue' => round($grandTotalAmount, 2),
                    'commission' => round($commissionAmount, 2),
                    'average_order_value' => round($avgOrderValue, 2)
                ],
                'daily_breakdown' => $dailyBreakdown,
                'restaurant_breakdown' => $restaurantBreakdown
            ]
        ]);
    }

    /**
     * US-040: List all users with filtering.
     */
    public function listUsers(Request $request)
    {
        $query = User::query();

        if ($request->filled('role')) {
            $query->where('role', $request->role);
        }

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('email', 'like', "%{$search}%");
            });
        }

        $users = $query->orderBy('created_at', 'desc')->get();

        return response()->json([
            'status' => 'success',
            'data' => $users
        ]);
    }

    /**
     * US-040: Create a new user.
     */
    public function createUser(Request $request)
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users',
            'password' => 'required|string|min:6',
            'role' => 'required|string|in:customer,restaurant,admin',
        ]);

        $user = User::create([
            'name' => $request->name,
            'email' => $request->email,
            'password' => bcrypt($request->password),
            'role' => $request->role,
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'User created successfully.',
            'data' => $user
        ], 201);
    }

    /**
     * US-040: Update user details.
     */
    public function updateUser(Request $request, $id)
    {
        $user = User::findOrFail($id);

        $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users,email,' . $id,
            'role' => 'required|string|in:customer,restaurant,admin',
            'password' => 'nullable|string|min:6',
        ]);

        $data = [
            'name' => $request->name,
            'email' => $request->email,
            'role' => $request->role,
        ];

        if ($request->filled('password')) {
            $data['password'] = bcrypt($request->password);
        }

        $user->update($data);

        return response()->json([
            'status' => 'success',
            'message' => 'User updated successfully.',
            'data' => $user
        ]);
    }

    /**
     * US-040: Delete user account.
     */
    public function deleteUser($id)
    {
        $user = User::findOrFail($id);

        // Security check: cannot delete oneself
        if (auth()->id() == $user->id) {
            return response()->json([
                'status' => 'error',
                'message' => 'You cannot delete your own admin account.'
            ], 400);
        }

        $user->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'User account deleted successfully.'
        ]);
    }
}
