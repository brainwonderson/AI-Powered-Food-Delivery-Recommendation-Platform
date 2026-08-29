<?php

namespace Tests\Feature;

use App\Models\MenuItem;
use App\Models\Restaurant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CartTest extends TestCase
{
    use RefreshDatabase;

    /**
     * Test adding a food item to the shopping cart.
     */
    public function test_user_can_add_item_to_cart(): void
    {
        $restaurant = Restaurant::factory()->create();
        $menuItem = MenuItem::factory()->create(['restaurant_id' => $restaurant->id]);

        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $response = $this->postJson('/api/cart', [
            'menu_item_id' => $menuItem->id,
            'quantity' => 2,
        ]);

        $response->assertStatus(200)
            ->assertJson([
                'status' => 'success',
                'message' => 'Item added to cart successfully',
            ]);

        $this->assertDatabaseHas('cart_items', [
            'user_id' => $user->id,
            'menu_item_id' => $menuItem->id,
            'quantity' => 2,
        ]);
    }

    /**
     * Test single-restaurant ordering policy restriction.
     */
    public function test_user_cannot_add_items_from_different_restaurants(): void
    {
        $r1 = Restaurant::factory()->create(['name' => 'Sushi Master']);
        $r2 = Restaurant::factory()->create(['name' => 'Pizza Bella']);

        $item1 = MenuItem::factory()->create(['restaurant_id' => $r1->id]);
        $item2 = MenuItem::factory()->create(['restaurant_id' => $r2->id]);

        $user = User::factory()->create();
        Sanctum::actingAs($user);

        // Add item from Restaurant 1
        $this->postJson('/api/cart', [
            'menu_item_id' => $item1->id,
            'quantity' => 1,
        ]);

        // Attempt to add item from Restaurant 2
        $response = $this->postJson('/api/cart', [
            'menu_item_id' => $item2->id,
            'quantity' => 1,
        ]);

        $response->assertStatus(422)
            ->assertJson([
                'status' => 'conflict',
                'message' => 'Your cart contains items from a different restaurant.',
            ]);
    }

    /**
     * Test clearing conflict and starting new order.
     */
    public function test_user_can_clear_cart_conflict_and_start_new_order(): void
    {
        $r1 = Restaurant::factory()->create();
        $r2 = Restaurant::factory()->create();

        $item1 = MenuItem::factory()->create(['restaurant_id' => $r1->id]);
        $item2 = MenuItem::factory()->create(['restaurant_id' => $r2->id]);

        $user = User::factory()->create();
        Sanctum::actingAs($user);

        // Add item 1
        $this->postJson('/api/cart', [
            'menu_item_id' => $item1->id,
            'quantity' => 1,
        ]);

        // Clear cart and add item 2
        $response = $this->postJson('/api/cart', [
            'menu_item_id' => $item2->id,
            'quantity' => 3,
            'clear_cart' => true,
        ]);

        $response->assertStatus(200);

        // Check database only has item 2
        $this->assertDatabaseMissing('cart_items', ['menu_item_id' => $item1->id]);
        $this->assertDatabaseHas('cart_items', [
            'menu_item_id' => $item2->id,
            'quantity' => 3,
        ]);
    }

    /**
     * Test updating quantity and automatic deletion when quantity is 0 or less.
     */
    public function test_user_can_update_cart_quantity_and_delete(): void
    {
        $restaurant = Restaurant::factory()->create();
        $menuItem = MenuItem::factory()->create(['restaurant_id' => $restaurant->id]);

        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $response = $this->postJson('/api/cart', [
            'menu_item_id' => $menuItem->id,
            'quantity' => 1,
        ]);
        
        $cartItemId = $response->json('data.id');

        // Update quantity to 5
        $response = $this->putJson('/api/cart/' . $cartItemId, [
            'quantity' => 5,
        ]);

        $response->assertStatus(200);
        $this->assertDatabaseHas('cart_items', ['id' => $cartItemId, 'quantity' => 5]);

        // Update quantity to 0 (which should delete item)
        $response = $this->putJson('/api/cart/' . $cartItemId, [
            'quantity' => 0,
        ]);

        $response->assertStatus(200);
        $this->assertDatabaseMissing('cart_items', ['id' => $cartItemId]);
    }
}
