<?php

namespace Tests\Feature;

use App\Models\MenuItem;
use App\Models\Restaurant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class WishlistTest extends TestCase
{
    use RefreshDatabase;

    /**
     * Test adding and removing (toggling) a food item in a user's wishlist.
     */
    public function test_user_can_toggle_food_item_in_wishlist(): void
    {
        $restaurant = Restaurant::factory()->create();
        $menuItem = MenuItem::factory()->create(['restaurant_id' => $restaurant->id]);

        $user = User::factory()->create();
        Sanctum::actingAs($user);

        // 1. Add to wishlist
        $response = $this->postJson('/api/wishlist/toggle', [
            'menu_item_id' => $menuItem->id,
        ]);

        $response->assertStatus(200)
            ->assertJson([
                'status' => 'success',
                'message' => 'Added to wishlist successfully',
                'data' => [
                    'favorited' => true
                ]
            ]);

        $this->assertTrue($user->wishlist()->where('menu_item_id', $menuItem->id)->exists());

        // 2. Remove from wishlist (toggle again)
        $response = $this->postJson('/api/wishlist/toggle', [
            'menu_item_id' => $menuItem->id,
        ]);

        $response->assertStatus(200)
            ->assertJson([
                'status' => 'success',
                'message' => 'Removed from wishlist successfully',
                'data' => [
                    'favorited' => false
                ]
            ]);

        $this->assertFalse($user->wishlist()->where('menu_item_id', $menuItem->id)->exists());
    }

    /**
     * Test retrieving the list of wishlisted food items.
     */
    public function test_user_can_retrieve_wishlist_items(): void
    {
        $restaurant = Restaurant::factory()->create();
        $menuItem = MenuItem::factory()->create([
            'restaurant_id' => $restaurant->id,
            'name' => 'Favorited Sushi',
        ]);

        $user = User::factory()->create();
        $user->wishlist()->attach($menuItem->id);

        Sanctum::actingAs($user);

        $response = $this->getJson('/api/wishlist');

        $response->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'Favorited Sushi')
            ->assertJsonPath('data.0.is_wishlisted', true);
    }

    /**
     * Test guest users cannot modify wishlists.
     */
    public function test_guest_cannot_modify_wishlist(): void
    {
        $response = $this->postJson('/api/wishlist/toggle', [
            'menu_item_id' => 1,
        ]);

        $response->assertStatus(401);
    }
}
