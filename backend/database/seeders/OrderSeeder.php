<?php

namespace Database\Seeders;

use App\Models\User;
use App\Models\Restaurant;
use App\Models\MenuItem;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Review;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class OrderSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // 1. Create extra customer accounts for variety
        $customers = [];
        $customerData = [
            ['name' => 'Alice Carter', 'email' => 'alice@example.com'],
            ['name' => 'Bob Miller', 'email' => 'bob@example.com'],
            ['name' => 'Charlie Smith', 'email' => 'charlie@example.com'],
            ['name' => 'Diana Prince', 'email' => 'diana@example.com'],
            ['name' => 'Evan Wright', 'email' => 'evan@example.com'],
        ];

        foreach ($customerData as $data) {
            $customers[] = User::updateOrCreate(
                ['email' => $data['email']],
                [
                    'name' => $data['name'],
                    'role' => 'customer',
                    'password' => bcrypt('password123'),
                ]
            );
        }

        // Add the default customer from DatabaseSeeder too
        $defaultCustomer = User::where('email', 'customer@example.com')->first();
        if ($defaultCustomer) {
            $customers[] = $defaultCustomer;
        }

        $restaurants = Restaurant::with('menuItems')->where('is_active', true)->get();
        if ($restaurants->isEmpty()) {
            return;
        }

        // Address lists for delivery simulation
        $addresses = [
            '123 Maple St, Downtown',
            '456 Oak Rd, West Side',
            '789 Pine Ave, Uptown',
            '321 Cedar Lane, East Side',
            '654 Elm St, Eco Park District',
            '987 Birch Boulevard, Waterfront',
        ];

        $paymentMethods = ['Cash on Delivery', 'Credit Card', 'E-Wallet'];
        $orderStatuses = ['pending', 'preparing', 'ready', 'on_delivery', 'completed', 'cancelled'];
        
        $promoCodes = ['SMART10', 'EATS5', 'WOK15', 'TASTY20', 'MEAL8'];

        // Disable query log and start seeding
        DB::connection()->unsetEventDispatcher();

        // 2. Loop through the last 30 days
        for ($i = 30; $i >= 0; $i--) {
            $date = Carbon::now()->subDays($i);
            
            // Random number of orders per day (2 to 5)
            $ordersToday = rand(2, 5);

            for ($j = 0; $j < $ordersToday; $j++) {
                // Select random customer & restaurant
                $customer = $customers[array_rand($customers)];
                $restaurant = $restaurants->random();
                
                $menuItems = $restaurant->menuItems;
                if ($menuItems->isEmpty()) {
                    continue;
                }

                // Pick 1 to 3 items
                $numItems = rand(1, 3);
                $selectedItems = $menuItems->random(min($numItems, $menuItems->count()));

                $subtotal = 0.00;
                $itemsData = [];

                foreach ($selectedItems as $menuItem) {
                    $qty = rand(1, 2);
                    $price = floatval($menuItem->price);
                    $subtotal += $price * $qty;
                    $itemsData[] = [
                        'menu_item_id' => $menuItem->id,
                        'quantity' => $qty,
                        'price' => $price,
                    ];
                }

                // Delivery fee: base $2.00 + $0.50/km
                $deliveryFee = 2.00 + (floatval($restaurant->distance) * 0.50);

                // Discount logic (apply random promo 30% of the time)
                $discountAmount = 0.00;
                $promoUsed = null;
                if (rand(1, 100) <= 30) {
                    $promoUsed = $promoCodes[array_rand($promoCodes)];
                    $discountPct = rand(5, 20); // 5% to 20% discount
                    $discountAmount = round($subtotal * ($discountPct / 100), 2);
                }

                $grandTotal = max($subtotal + $deliveryFee - $discountAmount, 2.00);

                // Set order status based on date
                if ($i === 0) {
                    // Today's orders can be in any state
                    $status = $orderStatuses[array_rand($orderStatuses)];
                } else {
                    // Past orders are either completed (85%) or cancelled (15%)
                    $status = (rand(1, 100) <= 85) ? 'completed' : 'cancelled';
                }

                // Create the Order
                $order = Order::create([
                    'user_id' => $customer->id,
                    'restaurant_id' => $restaurant->id,
                    'delivery_address' => $addresses[array_rand($addresses)],
                    'payment_method' => $paymentMethods[array_rand($paymentMethods)],
                    'promo_code' => $promoUsed,
                    'status' => $status,
                    'subtotal' => round($subtotal, 2),
                    'discount_amount' => round($discountAmount, 2),
                    'delivery_fee' => round($deliveryFee, 2),
                    'grand_total' => round($grandTotal, 2),
                ]);

                // Update timestamps manually for history simulation
                // Distribute time across the day
                $orderTime = $date->copy()->setHour(rand(8, 22))->setMinute(rand(0, 59))->setSecond(rand(0, 59));
                $order->created_at = $orderTime;
                $order->updated_at = $status === 'completed' 
                    ? $orderTime->copy()->addMinutes(rand(20, 50)) 
                    : ($status === 'cancelled' ? $orderTime->copy()->addMinutes(rand(5, 15)) : $orderTime);
                $order->save();

                // Create Order Items
                foreach ($itemsData as $item) {
                    $orderItem = OrderItem::create([
                        'order_id' => $order->id,
                        'menu_item_id' => $item['menu_item_id'],
                        'quantity' => $item['quantity'],
                        'price' => $item['price'],
                    ]);
                    $orderItem->created_at = $orderTime;
                    $orderItem->updated_at = $orderItem->created_at;
                    $orderItem->save();
                }

                // If completed, add reviews 70% of the time
                if ($status === 'completed' && rand(1, 100) <= 70) {
                    $ratings = [4, 5, 5, 5, 3]; // Weight towards high reviews
                    $comments = [
                        'Sangat lezat dan porsinya pas!',
                        'Pengiriman cepat, makanan masih panas.',
                        'Suka sekali dengan rasanya, recommended!',
                        'Enak, tapi agak dingin pas sampai.',
                        'Luar biasa rasanya! Pasti pesan lagi nanti.',
                        'Bumbu pas dan dagingnya empuk.',
                    ];
                    
                    $review = Review::create([
                        'user_id' => $customer->id,
                        'restaurant_id' => $restaurant->id,
                        'order_id' => $order->id,
                        'rating' => $ratings[array_rand($ratings)],
                        'comment' => $comments[array_rand($comments)],
                    ]);
                    $review->created_at = $order->updated_at->copy()->addMinutes(rand(10, 120));
                    $review->updated_at = $review->created_at;
                    $review->save();
                }
            }
        }
    }
}
