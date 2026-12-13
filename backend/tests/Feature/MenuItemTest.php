<?php

namespace Tests\Feature;

use App\Models\MenuItem;
use App\Models\Restaurant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class MenuItemTest extends TestCase
{
    use RefreshDatabase;

    /**
     * Test listing menu items as an authenticated user.
     */
    public function test_authenticated_user_can_list_menu_items(): void
    {
        $restaurant = Restaurant::factory()->create();
        
        MenuItem::factory()->count(3)->create([
            'restaurant_id' => $restaurant->id,
            'is_available' => true,
        ]);

        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $response = $this->getJson('/api/menu-items');

        $response->assertStatus(200)
            ->assertJsonStructure([
                'status',
                'message',
                'data' => [
                    '*' => [
                        'id',
                        'restaurant_id',
                        'name',
                        'slug',
                        'description',
                        'price',
                        'image_url',
                        'is_available',
                        'category',
                        'restaurant' => [
                            'id',
                            'name',
                            'slug',
                        ]
                    ]
                ]
            ])
            ->assertJsonCount(3, 'data');
    }

    /**
     * Test searching menu items by name.
     */
    public function test_authenticated_user_can_search_menu_items_by_name(): void
    {
        $restaurant = Restaurant::factory()->create();
        
        MenuItem::factory()->create([
            'restaurant_id' => $restaurant->id,
            'name' => 'Spicy Tuna Roll',
            'is_available' => true,
        ]);

        MenuItem::factory()->create([
            'restaurant_id' => $restaurant->id,
            'name' => 'Margherita Pizza',
            'is_available' => true,
        ]);

        $user = User::factory()->create();
        Sanctum::actingAs($user);

        // Search for 'Tuna'
        $response = $this->getJson('/api/menu-items?search=Tuna');

        $response->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'Spicy Tuna Roll');
    }

    /**
     * Test access controls for guest users.
     */
    public function test_unauthenticated_user_cannot_access_menu_items(): void
    {
        $response = $this->getJson('/api/menu-items');

        $response->assertStatus(401);
    }

    /**
     * Test a restaurant owner can create a menu item.
     */
    public function test_restaurant_owner_can_create_menu_item(): void
    {
        $seller = User::factory()->create(['role' => 'restaurant']);
        $restaurant = Restaurant::factory()->create(['user_id' => $seller->id]);

        Sanctum::actingAs($seller);

        $response = $this->postJson('/api/restaurant/menu-items', [
            'name' => 'Garlic Butter Naan',
            'description' => 'Soft naan bread brushed with fresh garlic butter.',
            'price' => 4.50,
            'category' => 'Appetizer',
            'is_available' => true,
        ]);

        $response->assertStatus(201)
            ->assertJsonPath('data.name', 'Garlic Butter Naan');

        $this->assertDatabaseHas('menu_items', [
            'name' => 'Garlic Butter Naan',
            'restaurant_id' => $restaurant->id,
        ]);
    }

    /**
     * Test a restaurant owner can update their own menu item.
     */
    public function test_restaurant_owner_can_update_menu_item(): void
    {
        $seller = User::factory()->create(['role' => 'restaurant']);
        $restaurant = Restaurant::factory()->create(['user_id' => $seller->id]);
        $menuItem = MenuItem::factory()->create([
            'restaurant_id' => $restaurant->id,
            'name' => 'Old Naan',
            'price' => 3.00,
            'category' => 'Appetizer',
        ]);

        Sanctum::actingAs($seller);

        $response = $this->putJson("/api/restaurant/menu-items/{$menuItem->id}", [
            'name' => 'New Garlic Naan',
            'description' => 'Soft naan bread brushed with fresh garlic butter.',
            'price' => 4.50,
            'category' => 'Appetizer',
            'is_available' => false,
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('data.name', 'New Garlic Naan')
            ->assertJsonPath('data.is_available', false);

        $this->assertDatabaseHas('menu_items', [
            'id' => $menuItem->id,
            'name' => 'New Garlic Naan',
            'price' => 4.50,
            'is_available' => false,
        ]);
    }

    /**
     * Test a restaurant owner can delete their own menu item.
     */
    public function test_restaurant_owner_can_delete_menu_item(): void
    {
        $seller = User::factory()->create(['role' => 'restaurant']);
        $restaurant = Restaurant::factory()->create(['user_id' => $seller->id]);
        $menuItem = MenuItem::factory()->create(['restaurant_id' => $restaurant->id]);

        Sanctum::actingAs($seller);

        $response = $this->deleteJson("/api/restaurant/menu-items/{$menuItem->id}");

        $response->assertStatus(200);
        $this->assertDatabaseMissing('menu_items', ['id' => $menuItem->id]);
    }

    /**
     * Test a restaurant owner cannot modify another restaurant's menu item.
     */
    public function test_restaurant_owner_cannot_modify_other_restaurant_menu_item(): void
    {
        $seller1 = User::factory()->create(['role' => 'restaurant']);
        $restaurant1 = Restaurant::factory()->create(['user_id' => $seller1->id]);

        $seller2 = User::factory()->create(['role' => 'restaurant']);
        $restaurant2 = Restaurant::factory()->create(['user_id' => $seller2->id]);

        $menuItem2 = MenuItem::factory()->create([
            'restaurant_id' => $restaurant2->id,
            'name' => 'Secret Dish',
        ]);

        Sanctum::actingAs($seller1);

        // Try to update
        $response = $this->putJson("/api/restaurant/menu-items/{$menuItem2->id}", [
            'name' => 'Hacked Name',
            'price' => 1.00,
            'category' => 'Appetizer',
            'is_available' => true,
        ]);
        $response->assertStatus(403);

        // Try to delete
        $response = $this->deleteJson("/api/restaurant/menu-items/{$menuItem2->id}");
        $response->assertStatus(403);
    }
}
