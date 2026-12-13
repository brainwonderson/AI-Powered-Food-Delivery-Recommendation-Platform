<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\Restaurant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class OrderTest extends TestCase
{
    use RefreshDatabase;

    /**
     * Test list of orders for the authenticated customer.
     */
    public function test_customer_can_list_their_orders(): void
    {
        $customer = User::factory()->create(['role' => 'customer']);
        $restaurant = Restaurant::factory()->create();
        
        $order = Order::create([
            'user_id' => $customer->id,
            'restaurant_id' => $restaurant->id,
            'delivery_address' => 'Customer Home 123',
            'payment_method' => 'E-Wallet',
            'status' => 'pending',
            'subtotal' => 15.00,
            'delivery_fee' => 2.50,
            'grand_total' => 17.50,
        ]);

        Sanctum::actingAs($customer);

        $response = $this->getJson('/api/orders');

        $response->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $order->id)
            ->assertJsonPath('data.0.delivery_address', 'Customer Home 123');
    }

    /**
     * Test showing specific order details.
     */
    public function test_customer_can_view_specific_order_details(): void
    {
        $customer = User::factory()->create(['role' => 'customer']);
        $restaurant = Restaurant::factory()->create();
        
        $order = Order::create([
            'user_id' => $customer->id,
            'restaurant_id' => $restaurant->id,
            'delivery_address' => 'Customer Home 123',
            'payment_method' => 'E-Wallet',
            'status' => 'pending',
            'subtotal' => 15.00,
            'delivery_fee' => 2.50,
            'grand_total' => 17.50,
        ]);

        Sanctum::actingAs($customer);

        $response = $this->getJson("/api/orders/{$order->id}");

        $response->assertStatus(200)
            ->assertJsonPath('data.id', $order->id)
            ->assertJsonPath('data.grand_total', "17.50");
    }

    /**
     * Test a customer cannot access other customer's order.
     */
    public function test_customer_cannot_view_other_customers_order(): void
    {
        $customer1 = User::factory()->create(['role' => 'customer']);
        $customer2 = User::factory()->create(['role' => 'customer']);
        $restaurant = Restaurant::factory()->create();
        
        $order2 = Order::create([
            'user_id' => $customer2->id,
            'restaurant_id' => $restaurant->id,
            'delivery_address' => 'Customer 2 Address',
            'payment_method' => 'E-Wallet',
            'status' => 'pending',
            'subtotal' => 15.00,
            'delivery_fee' => 2.50,
            'grand_total' => 17.50,
        ]);

        Sanctum::actingAs($customer1);

        $response = $this->getJson("/api/orders/{$order2->id}");

        $response->assertStatus(404);
    }

    /**
     * Test unauthenticated guest cannot list orders.
     */
    public function test_guest_cannot_access_orders(): void
    {
        $response = $this->getJson('/api/orders');

        $response->assertStatus(401);
    }
}
