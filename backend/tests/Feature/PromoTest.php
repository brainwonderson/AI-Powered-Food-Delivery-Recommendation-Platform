<?php

namespace Tests\Feature;

use App\Models\Promo;
use App\Models\Restaurant;
use App\Models\User;
use App\Models\MenuItem;
use App\Models\CartItem;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PromoTest extends TestCase
{
    use RefreshDatabase;

    /**
     * Test list of promos for the restaurant owner.
     */
    public function test_restaurant_owner_can_list_promos(): void
    {
        $seller = User::factory()->create(['role' => 'restaurant']);
        $restaurant = Restaurant::factory()->create(['user_id' => $seller->id]);
        Promo::create([
            'restaurant_id' => $restaurant->id,
            'code' => 'DISCOUNT10',
            'discount_type' => 'percentage',
            'discount_value' => 10.00,
            'min_order_amount' => 15.00,
            'is_active' => true
        ]);

        Sanctum::actingAs($seller);

        $response = $this->getJson('/api/restaurant/promos');

        $response->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.code', 'DISCOUNT10');
    }

    /**
     * Test creating a promo code.
     */
    public function test_restaurant_owner_can_create_promo(): void
    {
        $seller = User::factory()->create(['role' => 'restaurant']);
        $restaurant = Restaurant::factory()->create(['user_id' => $seller->id]);

        Sanctum::actingAs($seller);

        $response = $this->postJson('/api/restaurant/promos', [
            'code' => 'SAVE5',
            'discount_type' => 'fixed',
            'discount_value' => 5.00,
            'min_order_amount' => 20.00,
            'is_active' => true
        ]);

        $response->assertStatus(201)
            ->assertJsonPath('data.code', 'SAVE5');

        $this->assertDatabaseHas('promos', [
            'code' => 'SAVE5',
            'restaurant_id' => $restaurant->id,
            'discount_value' => 5.00
        ]);
    }

    /**
     * Test updating a promo code.
     */
    public function test_restaurant_owner_can_update_promo(): void
    {
        $seller = User::factory()->create(['role' => 'restaurant']);
        $restaurant = Restaurant::factory()->create(['user_id' => $seller->id]);
        $promo = Promo::create([
            'restaurant_id' => $restaurant->id,
            'code' => 'SAVE5',
            'discount_type' => 'fixed',
            'discount_value' => 5.00,
            'min_order_amount' => 20.00,
            'is_active' => true
        ]);

        Sanctum::actingAs($seller);

        $response = $this->putJson("/api/restaurant/promos/{$promo->id}", [
            'code' => 'SAVE10',
            'discount_type' => 'fixed',
            'discount_value' => 10.00,
            'min_order_amount' => 30.00,
            'is_active' => false
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('data.code', 'SAVE10');

        $this->assertDatabaseHas('promos', [
            'id' => $promo->id,
            'code' => 'SAVE10',
            'discount_value' => 10.00,
            'is_active' => false
        ]);
    }

    /**
     * Test deleting a promo code.
     */
    public function test_restaurant_owner_can_delete_promo(): void
    {
        $seller = User::factory()->create(['role' => 'restaurant']);
        $restaurant = Restaurant::factory()->create(['user_id' => $seller->id]);
        $promo = Promo::create([
            'restaurant_id' => $restaurant->id,
            'code' => 'SAVE5',
            'discount_type' => 'fixed',
            'discount_value' => 5.00,
            'min_order_amount' => 20.00,
            'is_active' => true
        ]);

        Sanctum::actingAs($seller);

        $response = $this->deleteJson("/api/restaurant/promos/{$promo->id}");

        $response->assertStatus(200);
        $this->assertDatabaseMissing('promos', ['id' => $promo->id]);
    }

    /**
     * Test customer can apply promo code to cart.
     */
    public function test_customer_can_apply_promo_to_cart(): void
    {
        $seller = User::factory()->create(['role' => 'restaurant']);
        $restaurant = Restaurant::factory()->create(['user_id' => $seller->id]);
        
        $menuItem = MenuItem::create([
            'restaurant_id' => $restaurant->id,
            'name' => 'Pizza',
            'slug' => 'pizza',
            'price' => 10.00,
            'category' => 'Main Course',
            'is_available' => true
        ]);

        $promo = Promo::create([
            'restaurant_id' => $restaurant->id,
            'code' => 'DISCOUNT50',
            'discount_type' => 'percentage',
            'discount_value' => 50.00,
            'min_order_amount' => 15.00,
            'is_active' => true
        ]);

        $customer = User::factory()->create(['role' => 'customer']);
        
        // Add items to cart to make subtotal $20 (exceeding min_order_amount of $15)
        CartItem::create([
            'user_id' => $customer->id,
            'menu_item_id' => $menuItem->id,
            'quantity' => 2
        ]);

        Sanctum::actingAs($customer);

        $response = $this->postJson('/api/cart/apply-promo', [
            'code' => 'DISCOUNT50',
            'restaurant_id' => $restaurant->id
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('data.code', 'DISCOUNT50')
            ->assertJsonPath('data.discount_amount', 10); // 50% of $20 is $10
    }
}
