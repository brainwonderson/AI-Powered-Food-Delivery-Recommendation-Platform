<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\Restaurant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class RevenueManagementTest extends TestCase
{
    use RefreshDatabase;

    public function test_restaurant_summary_splits_completed_food_sales_and_tracks_payouts(): void
    {
        $seller = User::factory()->create(['role' => 'restaurant']);
        $restaurant = Restaurant::factory()->create(['user_id' => $seller->id]);
        $customer = User::factory()->create(['role' => 'customer']);

        $firstOrder = $this->createOrder($customer, $restaurant, 'completed', 100000, 5000, 105000);
        $this->createOrder($customer, $restaurant, 'completed', 50000, 3000, 52000, 5000);
        $this->createOrder($customer, $restaurant, 'cancelled', 300000, 5000, 305000);

        $admin = User::factory()->create(['role' => 'admin']);
        DB::table('restaurant_payouts')->insert([
            'restaurant_id' => $restaurant->id,
            'recorded_by' => $admin->id,
            'amount' => 25000,
            'paid_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        Sanctum::actingAs($seller);

        $this->getJson('/api/restaurant/revenue')
            ->assertOk()
            ->assertJsonPath('data.gross_sales', 150000)
            ->assertJsonPath('data.completed_orders', 2)
            ->assertJsonPath('data.platform_commission', 15000)
            ->assertJsonPath('data.restaurant_earnings', 130000)
            ->assertJsonPath('data.paid_out', 25000)
            ->assertJsonPath('data.pending_payout', 105000);
    }

    public function test_admin_can_record_payout_only_up_to_restaurant_balance(): void
    {
        $seller = User::factory()->create(['role' => 'restaurant']);
        $restaurant = Restaurant::factory()->create(['user_id' => $seller->id]);
        $customer = User::factory()->create(['role' => 'customer']);
        $this->createOrder($customer, $restaurant, 'completed', 100000, 5000, 105000);
        $admin = User::factory()->create(['role' => 'admin']);

        Sanctum::actingAs($admin);

        $this->postJson("/api/admin/restaurants/{$restaurant->id}/payouts", [
            'amount' => 90000.01,
            'reference' => 'TRF-001',
        ])->assertUnprocessable();

        $this->postJson("/api/admin/restaurants/{$restaurant->id}/payouts", [
            'amount' => 90000,
            'reference' => 'TRF-001',
        ])->assertCreated()
            ->assertJsonPath('data.amount', '90000.00');

        $this->getJson('/api/admin/revenue')
            ->assertOk()
            ->assertJsonPath('data.summary.platform_commission', 10000)
            ->assertJsonPath('data.summary.restaurant_earnings', 90000)
            ->assertJsonPath('data.summary.paid_out', 90000)
            ->assertJsonPath('data.summary.pending_payout', 0);

        $this->getJson('/api/admin/reports')
            ->assertOk()
            ->assertJsonPath('data.summary.net_sales', 90000);

        $this->assertDatabaseCount('restaurant_payouts', 1);
    }

    private function createOrder(User $customer, Restaurant $restaurant, string $status, float $subtotal, float $deliveryFee, float $grandTotal, float $discount = 0): Order
    {
        return Order::create([
            'user_id' => $customer->id,
            'restaurant_id' => $restaurant->id,
            'delivery_address' => 'Customer Address',
            'payment_method' => 'Cash on Delivery',
            'status' => $status,
            'subtotal' => $subtotal,
            'discount_amount' => $discount,
            'delivery_fee' => $deliveryFee,
            'grand_total' => $grandTotal,
        ]);
    }
}
