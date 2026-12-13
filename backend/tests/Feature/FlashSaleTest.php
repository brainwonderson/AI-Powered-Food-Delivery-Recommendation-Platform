<?php

namespace Tests\Feature;

use App\Models\FlashSale;
use App\Models\MenuItem;
use App\Models\Restaurant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class FlashSaleTest extends TestCase
{
    use RefreshDatabase;

    /**
     * Test restaurant owner can submit a flash sale, defaulting to pending status.
     */
    public function test_restaurant_owner_can_submit_flash_sale_as_pending(): void
    {
        $seller = User::factory()->create(['role' => 'restaurant']);
        $restaurant = Restaurant::factory()->create(['user_id' => $seller->id]);
        $menuItem = MenuItem::create([
            'restaurant_id' => $restaurant->id,
            'name' => 'Burger',
            'slug' => 'burger',
            'price' => 10.00,
            'category' => 'Main Course',
            'is_available' => true
        ]);

        Sanctum::actingAs($seller);

        $response = $this->postJson('/api/restaurant/flash-sales', [
            'menu_item_id' => $menuItem->id,
            'flash_sale_price' => 5.00,
            'start_time' => now()->addHour()->toDateTimeString(),
            'end_time' => now()->addHours(3)->toDateTimeString(),
        ]);

        $response->assertStatus(201)
            ->assertJsonPath('data.status', 'pending');

        $this->assertDatabaseHas('flash_sales', [
            'menu_item_id' => $menuItem->id,
            'flash_sale_price' => 5.00,
            'status' => 'pending'
        ]);
    }

    /**
     * Test admin can list all flash sales.
     */
    public function test_admin_can_list_all_flash_sales(): void
    {
        $seller = User::factory()->create(['role' => 'restaurant']);
        $restaurant = Restaurant::factory()->create(['user_id' => $seller->id]);
        $menuItem = MenuItem::create([
            'restaurant_id' => $restaurant->id,
            'name' => 'Burger',
            'slug' => 'burger',
            'price' => 10.00,
            'category' => 'Main Course',
            'is_available' => true
        ]);

        $flashSale = FlashSale::create([
            'restaurant_id' => $restaurant->id,
            'menu_item_id' => $menuItem->id,
            'flash_sale_price' => 5.00,
            'start_time' => now()->addHour(),
            'end_time' => now()->addHours(3),
            'status' => 'pending'
        ]);

        $admin = User::factory()->create(['role' => 'admin']);
        Sanctum::actingAs($admin);

        $response = $this->getJson('/api/admin/flash-sales');

        $response->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $flashSale->id);
    }

    /**
     * Test admin can approve a flash sale.
     */
    public function test_admin_can_approve_flash_sale(): void
    {
        $seller = User::factory()->create(['role' => 'restaurant']);
        $restaurant = Restaurant::factory()->create(['user_id' => $seller->id]);
        $menuItem = MenuItem::create([
            'restaurant_id' => $restaurant->id,
            'name' => 'Burger',
            'slug' => 'burger',
            'price' => 10.00,
            'category' => 'Main Course',
            'is_available' => true
        ]);

        $flashSale = FlashSale::create([
            'restaurant_id' => $restaurant->id,
            'menu_item_id' => $menuItem->id,
            'flash_sale_price' => 5.00,
            'start_time' => now()->addHour(),
            'end_time' => now()->addHours(3),
            'status' => 'pending'
        ]);

        $admin = User::factory()->create(['role' => 'admin']);
        Sanctum::actingAs($admin);

        $response = $this->putJson("/api/admin/flash-sales/{$flashSale->id}/status", [
            'status' => 'approved'
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('data.status', 'approved');

        $this->assertDatabaseHas('flash_sales', [
            'id' => $flashSale->id,
            'status' => 'approved'
        ]);
    }

    public function test_customer_menu_and_order_use_active_flash_sale_during_indonesia_local_time(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-12-05 05:42:00', 'UTC'));

        $seller = User::factory()->create(['role' => 'restaurant']);
        $restaurant = Restaurant::factory()->create([
            'user_id' => $seller->id,
            'latitude' => 0,
            'longitude' => 0,
        ]);
        $menuItem = MenuItem::create([
            'restaurant_id' => $restaurant->id,
            'name' => 'Ayam Penyet',
            'slug' => 'ayam-penyet',
            'price' => 32000,
            'category' => 'Main Course',
            'is_available' => true,
        ]);
        FlashSale::create([
            'restaurant_id' => $restaurant->id,
            'menu_item_id' => $menuItem->id,
            'flash_sale_price' => 20000,
            'start_time' => '2026-12-05 08:00:00',
            'end_time' => '2026-12-13 23:59:00',
            'status' => 'approved',
        ]);

        $customer = User::factory()->create(['role' => 'customer']);
        Sanctum::actingAs($customer);

        $this->getJson('/api/menu-items')
            ->assertOk()
            ->assertJsonPath('data.0.flash_sale_price', 20000);

        $this->postJson('/api/cart', [
            'menu_item_id' => $menuItem->id,
            'quantity' => 1,
        ])->assertOk();

        $this->getJson('/api/cart')
            ->assertOk()
            ->assertJsonPath('data.summary.subtotal', 20000);

        $this->postJson('/api/orders', [
            'delivery_address' => 'Customer Address',
            'payment_method' => 'Cash on Delivery',
            'latitude' => 0,
            'longitude' => 0,
        ])->assertCreated()
            ->assertJsonPath('data.subtotal', 20000);
    }

    /**
     * Test admin can reject a flash sale.
     */
    public function test_admin_can_reject_flash_sale(): void
    {
        $seller = User::factory()->create(['role' => 'restaurant']);
        $restaurant = Restaurant::factory()->create(['user_id' => $seller->id]);
        $menuItem = MenuItem::create([
            'restaurant_id' => $restaurant->id,
            'name' => 'Burger',
            'slug' => 'burger',
            'price' => 10.00,
            'category' => 'Main Course',
            'is_available' => true
        ]);

        $flashSale = FlashSale::create([
            'restaurant_id' => $restaurant->id,
            'menu_item_id' => $menuItem->id,
            'flash_sale_price' => 5.00,
            'start_time' => now()->addHour(),
            'end_time' => now()->addHours(3),
            'status' => 'pending'
        ]);

        $admin = User::factory()->create(['role' => 'admin']);
        Sanctum::actingAs($admin);

        $response = $this->putJson("/api/admin/flash-sales/{$flashSale->id}/status", [
            'status' => 'rejected'
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('data.status', 'rejected');

        $this->assertDatabaseHas('flash_sales', [
            'id' => $flashSale->id,
            'status' => 'rejected'
        ]);
    }

    /**
     * Test a non-admin role is unauthorized to approve/reject or list flash sales under admin API.
     */
    public function test_non_admin_cannot_manage_admin_flash_sales(): void
    {
        $seller = User::factory()->create(['role' => 'restaurant']);
        $restaurant = Restaurant::factory()->create(['user_id' => $seller->id]);
        $menuItem = MenuItem::create([
            'restaurant_id' => $restaurant->id,
            'name' => 'Burger',
            'slug' => 'burger',
            'price' => 10.00,
            'category' => 'Main Course',
            'is_available' => true
        ]);

        $flashSale = FlashSale::create([
            'restaurant_id' => $restaurant->id,
            'menu_item_id' => $menuItem->id,
            'flash_sale_price' => 5.00,
            'start_time' => now()->addHour(),
            'end_time' => now()->addHours(3),
            'status' => 'pending'
        ]);

        // Customer attempts admin actions
        $customer = User::factory()->create(['role' => 'customer']);
        Sanctum::actingAs($customer);

        $response = $this->getJson('/api/admin/flash-sales');
        $response->assertStatus(403); // Forbidden

        $response = $this->putJson("/api/admin/flash-sales/{$flashSale->id}/status", [
            'status' => 'approved'
        ]);
        $response->assertStatus(403); // Forbidden
    }
}
