<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\ProfileController;
use App\Http\Controllers\Api\RestaurantController;
use App\Http\Controllers\Api\MenuItemController;
use App\Http\Controllers\Api\WishlistController;
use App\Http\Controllers\Api\CartController;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\ReviewController;
use App\Http\Controllers\Api\RecommendationController;
use App\Http\Controllers\Api\TrendingController;
use App\Http\Controllers\Api\ChatbotController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\PromoController;
use App\Http\Controllers\Api\FlashSaleController;
use App\Http\Controllers\Api\AiAdvisorController;
use App\Http\Controllers\Api\AdminController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\RevenueController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

// Public authentication routes
Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);
Route::post('/auth/google', [AuthController::class, 'googleLogin']);

// Authenticated routes
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/user', function (Request $request) {
        $user = $request->user();
        if ($user->role === 'restaurant') {
            $user->load('restaurant.menuItems');
        }
        return response()->json([
            'status' => 'success',
            'data' => $user
        ]);
    });
    Route::post('/user/profile', [ProfileController::class, 'updateProfile']);
    Route::get('/restaurants', [RestaurantController::class, 'index']);
    Route::get('/menu-items', [MenuItemController::class, 'index']);
    Route::get('/menu-items/{idOrSlug}', [MenuItemController::class, 'show']);
    Route::get('/wishlist', [WishlistController::class, 'index']);
    Route::post('/wishlist/toggle', [WishlistController::class, 'toggle']);
    
    // Cart routes
    Route::get('/cart', [CartController::class, 'index']);
    Route::post('/cart', [CartController::class, 'store']);
    Route::post('/cart/apply-promo', [PromoController::class, 'applyPromo']);
    Route::put('/cart/{id}', [CartController::class, 'update']);
    Route::delete('/cart/{id}', [CartController::class, 'destroy']);
    Route::delete('/cart', [CartController::class, 'clear']);
    
    // Order routes
    Route::get('/orders', [OrderController::class, 'index']);
    Route::post('/orders', [OrderController::class, 'store']);
    Route::get('/orders/{id}', [OrderController::class, 'show']);
    Route::put('/orders/{id}/status', [OrderController::class, 'updateStatus']);
    
    // Review routes
    Route::post('/reviews', [ReviewController::class, 'store']);
    
    // Recommendation routes
    Route::get('/recommendations', [RecommendationController::class, 'index']);
    
    // Trending routes
    Route::get('/trending', [TrendingController::class, 'index']);
    
    // Chatbot route (US-015)
    Route::post('/chatbot', [ChatbotController::class, 'handleChat']);

    // Public Banners list for US-033
    Route::get('/banners', [AdminController::class, 'publicBanners']);
    
    // Notification routes
    Route::get('/notifications', [NotificationController::class, 'index']);
    Route::post('/notifications/read', [NotificationController::class, 'markRead']);
    Route::post('/notifications/{id}/read', [NotificationController::class, 'markRead']);

    Route::post('/logout', [AuthController::class, 'logout']);

    // Test role-protected routes
    Route::middleware('role:admin')->group(function () {
        Route::get('/admin/dashboard', function () {
            return response()->json(['status' => 'success', 'message' => 'Welcome Admin']);
        });
        Route::get('/admin/dashboard/stats', [AdminController::class, 'getDashboardStats']);
        Route::get('/admin/orders', [AdminController::class, 'listOrders']);
        Route::put('/admin/orders/{id}/status', [AdminController::class, 'updateOrderStatus']);
        Route::get('/admin/reports', [AdminController::class, 'getReports']);
        Route::get('/admin/revenue', [RevenueController::class, 'adminSummary']);
        Route::post('/admin/restaurants/{restaurantId}/payouts', [RevenueController::class, 'recordPayout']);

        Route::get('/admin/restaurants', [AdminController::class, 'listRestaurants']);
        Route::put('/admin/restaurants/{id}/status', [AdminController::class, 'updateRestaurantStatus']);
        Route::delete('/admin/restaurants/{id}', [AdminController::class, 'deleteRestaurant']);
        Route::get('/admin/customers', [AdminController::class, 'listCustomers']);
        Route::delete('/admin/customers/{id}', [AdminController::class, 'deleteCustomer']);

        // US-040 User Management Routes
        Route::get('/admin/users', [AdminController::class, 'listUsers']);
        Route::post('/admin/users', [AdminController::class, 'createUser']);
        Route::put('/admin/users/{id}', [AdminController::class, 'updateUser']);
        Route::delete('/admin/users/{id}', [AdminController::class, 'deleteUser']);

        Route::get('/admin/banners', [AdminController::class, 'listBanners']);
        Route::post('/admin/banners', [AdminController::class, 'storeBanner']);
        Route::post('/admin/banners/{id}', [AdminController::class, 'updateBanner']);
        Route::delete('/admin/banners/{id}', [AdminController::class, 'deleteBanner']);
        Route::get('/admin/flash-sales', [AdminController::class, 'listFlashSales']);
        Route::put('/admin/flash-sales/{id}/status', [AdminController::class, 'updateFlashSaleStatus']);
    });

    Route::get('/restaurant/dashboard', function () {
        return response()->json(['status' => 'success', 'message' => 'Welcome Seller']);
    })->middleware('role:restaurant');

    Route::middleware('role:restaurant')->group(function () {
        Route::get('/restaurant/revenue', [RevenueController::class, 'restaurantSummary']);
        Route::put('/restaurant/status', [RestaurantController::class, 'updateStatus']);
        Route::post('/restaurant/profile', [RestaurantController::class, 'updateProfile']);
        Route::get('/restaurant/orders', [OrderController::class, 'restaurantOrders']);
        Route::post('/restaurant/menu-items', [MenuItemController::class, 'store']);
        Route::put('/restaurant/menu-items/{id}', [MenuItemController::class, 'update']);
        Route::delete('/restaurant/menu-items/{id}', [MenuItemController::class, 'destroy']);
        Route::get('/restaurant/categories', [CategoryController::class, 'index']);
        Route::post('/restaurant/categories', [CategoryController::class, 'store']);
        Route::put('/restaurant/categories/{id}', [CategoryController::class, 'update']);
        Route::delete('/restaurant/categories/{id}', [CategoryController::class, 'destroy']);
        Route::get('/restaurant/promos', [PromoController::class, 'index']);
        Route::post('/restaurant/promos', [PromoController::class, 'store']);
        Route::put('/restaurant/promos/{id}', [PromoController::class, 'update']);
        Route::delete('/restaurant/promos/{id}', [PromoController::class, 'destroy']);
        Route::get('/restaurant/flash-sales', [FlashSaleController::class, 'index']);
        Route::post('/restaurant/flash-sales', [FlashSaleController::class, 'store']);
        Route::put('/restaurant/flash-sales/{id}', [FlashSaleController::class, 'update']);
        Route::delete('/restaurant/flash-sales/{id}', [FlashSaleController::class, 'destroy']);

        // AI Restaurant routes for US-027, US-028, US-029
        Route::get('/restaurant/ai/sales-prediction', [AiAdvisorController::class, 'predictSales']);
        Route::get('/restaurant/ai/stock-prediction', [AiAdvisorController::class, 'predictStock']);
        Route::get('/restaurant/ai/menu-recommendations', [AiAdvisorController::class, 'recommendMenu']);

        // AI Review Analysis for US-030
        Route::get('/restaurant/reviews', [ReviewController::class, 'restaurantReviews']);
    });
});
