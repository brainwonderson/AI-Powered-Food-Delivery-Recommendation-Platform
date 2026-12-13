<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\Restaurant;
use App\Models\Order;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class RoleTest extends TestCase
{
    use RefreshDatabase;

    /**
     * Test admin role verification helper.
     */
    public function test_user_model_role_helper_methods(): void
    {
        $customer = User::factory()->make(['role' => 'customer']);
        $restaurant = User::factory()->make(['role' => 'restaurant']);
        $admin = User::factory()->make(['role' => 'admin']);

        $this->assertTrue($customer->isCustomer());
        $this->assertFalse($customer->isRestaurant());
        $this->assertFalse($customer->isAdmin());

        $this->assertTrue($restaurant->isRestaurant());
        $this->assertFalse($restaurant->isCustomer());
        $this->assertFalse($restaurant->isAdmin());

        $this->assertTrue($admin->isAdmin());
        $this->assertFalse($admin->isCustomer());
        $this->assertFalse($admin->isRestaurant());
    }

    /**
     * Test admin accessing admin dashboard.
     */
    public function test_admin_user_can_access_admin_dashboard(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        Sanctum::actingAs($admin);

        $response = $this->getJson('/api/admin/dashboard');

        $response->assertStatus(200)
            ->assertJson([
                'status' => 'success',
                'message' => 'Welcome Admin'
            ]);
    }

    /**
     * Test customer cannot access admin dashboard.
     */
    public function test_customer_cannot_access_admin_dashboard(): void
    {
        $customer = User::factory()->create(['role' => 'customer']);
        Sanctum::actingAs($customer);

        $response = $this->getJson('/api/admin/dashboard');

        $response->assertStatus(403)
            ->assertJson([
                'status' => 'error',
                'message' => 'Forbidden: You do not have permission to access this resource.'
            ]);
    }

    /**
     * Test restaurant owner accessing seller dashboard.
     */
    public function test_restaurant_user_can_access_restaurant_dashboard(): void
    {
        $seller = User::factory()->create(['role' => 'restaurant']);
        Sanctum::actingAs($seller);

        $response = $this->getJson('/api/restaurant/dashboard');

        $response->assertStatus(200)
            ->assertJson([
                'status' => 'success',
                'message' => 'Welcome Seller'
            ]);
    }

    /**
     * Test customer cannot access seller dashboard.
     */
    public function test_customer_cannot_access_restaurant_dashboard(): void
    {
        $customer = User::factory()->create(['role' => 'customer']);
        Sanctum::actingAs($customer);

        $response = $this->getJson('/api/restaurant/dashboard');

        $response->assertStatus(403);
    }

    /**
     * Test the /user endpoint eager loads the restaurant profile and its menu items for a restaurant owner.
     */
    public function test_user_endpoint_loads_restaurant_for_restaurant_owner(): void
    {
        $seller = User::factory()->create(['role' => 'restaurant']);
        $restaurant = Restaurant::factory()->create([
            'user_id' => $seller->id,
            'name' => 'Pizza Palace',
        ]);
        
        Sanctum::actingAs($seller);

        $response = $this->getJson('/api/user');

        $response->assertStatus(200)
            ->assertJsonStructure([
                'status',
                'data' => [
                    'id',
                    'role',
                    'restaurant' => [
                        'id',
                        'name',
                        'menu_items'
                    ]
                ]
            ])
            ->assertJsonPath('data.restaurant.name', 'Pizza Palace');
    }

    /**
     * Test that a restaurant owner can toggle their restaurant active status.
     */
    public function test_restaurant_owner_can_toggle_active_status(): void
    {
        $seller = User::factory()->create(['role' => 'restaurant']);
        $restaurant = Restaurant::factory()->create([
            'user_id' => $seller->id,
            'is_active' => true,
        ]);

        Sanctum::actingAs($seller);

        // Turn offline
        $response = $this->putJson('/api/restaurant/status', [
            'is_active' => false
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('data.is_active', false);

        $this->assertDatabaseHas('restaurants', [
            'id' => $restaurant->id,
            'is_active' => false
        ]);

        // Turn online again
        $response = $this->putJson('/api/restaurant/status', [
            'is_active' => true
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('data.is_active', true);
    }

    /**
     * Test that a restaurant owner can retrieve orders placed at their restaurant.
     */
    public function test_restaurant_owner_can_retrieve_their_restaurant_orders(): void
    {
        $seller = User::factory()->create(['role' => 'restaurant']);
        $restaurant = Restaurant::factory()->create(['user_id' => $seller->id]);

        $customer = User::factory()->create(['role' => 'customer']);
        
        // Create an order for this restaurant
        $order = Order::create([
            'user_id' => $customer->id,
            'restaurant_id' => $restaurant->id,
            'delivery_address' => 'Customer Address 123',
            'payment_method' => 'Cash on Delivery',
            'status' => 'pending',
            'subtotal' => 20.00,
            'delivery_fee' => 3.00,
            'grand_total' => 23.00,
        ]);

        Sanctum::actingAs($seller);

        $response = $this->getJson('/api/restaurant/orders');

        $response->assertStatus(200)
            ->assertJsonStructure([
                'status',
                'message',
                'data' => [
                    '*' => [
                        'id',
                        'restaurant_id',
                        'grand_total',
                        'status',
                    ]
                ]
            ])
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $order->id);
    }

    /**
     * Test that a customer cannot retrieve restaurant orders.
     */
    public function test_customer_cannot_retrieve_restaurant_orders(): void
    {
        $customer = User::factory()->create(['role' => 'customer']);
        Sanctum::actingAs($customer);

        $response = $this->getJson('/api/restaurant/orders');

        $response->assertStatus(403);
    }
}
