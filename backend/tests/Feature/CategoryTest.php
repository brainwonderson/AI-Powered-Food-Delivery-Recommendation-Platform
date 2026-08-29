<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\MenuItem;
use App\Models\Restaurant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CategoryTest extends TestCase
{
    use RefreshDatabase;

    /**
     * Test list of categories for the restaurant owner.
     */
    public function test_restaurant_owner_can_list_categories(): void
    {
        $seller = User::factory()->create(['role' => 'restaurant']);
        $restaurant = Restaurant::factory()->create(['user_id' => $seller->id]);
        Category::create([
            'restaurant_id' => $restaurant->id,
            'name' => 'Pizza Pies',
            'slug' => 'pizza-pies',
        ]);

        Sanctum::actingAs($seller);

        $response = $this->getJson('/api/restaurant/categories');

        $response->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'Pizza Pies');
    }

    /**
     * Test creating a category.
     */
    public function test_restaurant_owner_can_create_category(): void
    {
        $seller = User::factory()->create(['role' => 'restaurant']);
        $restaurant = Restaurant::factory()->create(['user_id' => $seller->id]);

        Sanctum::actingAs($seller);

        $response = $this->postJson('/api/restaurant/categories', [
            'name' => 'Soft Drinks'
        ]);

        $response->assertStatus(201)
            ->assertJsonPath('data.name', 'Soft Drinks');

        $this->assertDatabaseHas('categories', [
            'name' => 'Soft Drinks',
            'restaurant_id' => $restaurant->id
        ]);
    }

    /**
     * Test updating a category cascades to menu items.
     */
    public function test_restaurant_owner_can_update_category_with_cascade(): void
    {
        $seller = User::factory()->create(['role' => 'restaurant']);
        $restaurant = Restaurant::factory()->create(['user_id' => $seller->id]);
        $category = Category::create([
            'restaurant_id' => $restaurant->id,
            'name' => 'Cold Appetizers',
            'slug' => 'cold-appetizers'
        ]);

        $menuItem = MenuItem::create([
            'restaurant_id' => $restaurant->id,
            'name' => 'Salad',
            'slug' => 'salad',
            'price' => 5.00,
            'category' => 'Cold Appetizers',
            'is_available' => true,
        ]);

        Sanctum::actingAs($seller);

        $response = $this->putJson("/api/restaurant/categories/{$category->id}", [
            'name' => 'Fresh Appetizers'
        ]);

        $response->assertStatus(200);

        $this->assertDatabaseHas('categories', [
            'id' => $category->id,
            'name' => 'Fresh Appetizers'
        ]);

        // Assert cascade update in MenuItem
        $this->assertDatabaseHas('menu_items', [
            'id' => $menuItem->id,
            'category' => 'Fresh Appetizers'
        ]);
    }

    /**
     * Test deleting a category sets menu items category to Uncategorized.
     */
    public function test_restaurant_owner_can_delete_category_with_fallback(): void
    {
        $seller = User::factory()->create(['role' => 'restaurant']);
        $restaurant = Restaurant::factory()->create(['user_id' => $seller->id]);
        $category = Category::create([
            'restaurant_id' => $restaurant->id,
            'name' => 'Seasonal Specials',
            'slug' => 'seasonal-specials'
        ]);

        $menuItem = MenuItem::create([
            'restaurant_id' => $restaurant->id,
            'name' => 'Pumpkin Soup',
            'slug' => 'pumpkin-soup',
            'price' => 7.00,
            'category' => 'Seasonal Specials',
            'is_available' => true,
        ]);

        Sanctum::actingAs($seller);

        $response = $this->deleteJson("/api/restaurant/categories/{$category->id}");

        $response->assertStatus(200);
        $this->assertDatabaseMissing('categories', ['id' => $category->id]);

        // Assert fallback to 'Uncategorized' in MenuItem
        $this->assertDatabaseHas('menu_items', [
            'id' => $menuItem->id,
            'category' => 'Uncategorized'
        ]);
    }

    /**
     * Test category ownership validation.
     */
    public function test_restaurant_owner_cannot_modify_other_restaurant_categories(): void
    {
        $seller1 = User::factory()->create(['role' => 'restaurant']);
        $restaurant1 = Restaurant::factory()->create(['user_id' => $seller1->id]);

        $seller2 = User::factory()->create(['role' => 'restaurant']);
        $restaurant2 = Restaurant::factory()->create(['user_id' => $seller2->id]);

        $category2 = Category::create([
            'restaurant_id' => $restaurant2->id,
            'name' => 'Secret Category',
            'slug' => 'secret-category'
        ]);

        Sanctum::actingAs($seller1);

        // Try update
        $response = $this->putJson("/api/restaurant/categories/{$category2->id}", [
            'name' => 'Hacked Name'
        ]);
        $response->assertStatus(403);

        // Try delete
        $response = $this->deleteJson("/api/restaurant/categories/{$category2->id}");
        $response->assertStatus(403);
    }
}
