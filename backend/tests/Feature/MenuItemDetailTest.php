<?php

namespace Tests\Feature;

use App\Models\MenuItem;
use App\Models\Restaurant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class MenuItemDetailTest extends TestCase
{
    use RefreshDatabase;

    /**
     * Test retrieving a food item by its numerical database ID.
     */
    public function test_authenticated_user_can_view_menu_item_detail_by_id(): void
    {
        $restaurant = Restaurant::factory()->create(['name' => 'Pizza Place']);
        $menuItem = MenuItem::factory()->create([
            'restaurant_id' => $restaurant->id,
            'name' => 'Pepperoni Slice',
            'price' => 3.99,
        ]);

        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $response = $this->getJson('/api/menu-items/' . $menuItem->id);

        $response->assertStatus(200)
            ->assertJson([
                'status' => 'success',
                'message' => 'Menu item retrieved successfully',
                'data' => [
                    'id' => $menuItem->id,
                    'name' => 'Pepperoni Slice',
                    'price' => '3.99',
                    'restaurant' => [
                        'id' => $restaurant->id,
                        'name' => 'Pizza Place',
                    ]
                ]
            ]);
    }

    /**
     * Test retrieving a food item by its slug string.
     */
    public function test_authenticated_user_can_view_menu_item_detail_by_slug(): void
    {
        $restaurant = Restaurant::factory()->create();
        $menuItem = MenuItem::factory()->create([
            'restaurant_id' => $restaurant->id,
            'name' => 'California Roll',
            'slug' => 'california-roll',
        ]);

        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $response = $this->getJson('/api/menu-items/california-roll');

        $response->assertStatus(200)
            ->assertJson([
                'status' => 'success',
                'data' => [
                    'name' => 'California Roll',
                    'slug' => 'california-roll',
                ]
            ]);
    }

    /**
     * Test detail request on a non-existent item returns 404.
     */
    public function test_returns_404_if_menu_item_not_found(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $response = $this->getJson('/api/menu-items/non-existent-dish');

        $response->assertStatus(404);
    }
}
