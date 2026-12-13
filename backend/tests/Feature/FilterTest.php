<?php

namespace Tests\Feature;

use App\Models\MenuItem;
use App\Models\Restaurant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class FilterTest extends TestCase
{
    use RefreshDatabase;

    /**
     * Test filtering restaurants by minimum rating and maximum distance.
     */
    public function test_user_can_filter_restaurants_by_rating_and_distance(): void
    {
        // Restaurant 1: Highly rated & very close
        Restaurant::factory()->create([
            'name' => 'Close Bistro',
            'rating' => 4.80,
            'distance' => 1.50,
        ]);

        // Restaurant 2: Average rating & medium distance
        Restaurant::factory()->create([
            'name' => 'Medium Joint',
            'rating' => 4.20,
            'distance' => 4.50,
        ]);

        // Restaurant 3: Low rating & far away
        Restaurant::factory()->create([
            'name' => 'Far Tavern',
            'rating' => 3.80,
            'distance' => 8.00,
        ]);

        $user = User::factory()->create();
        Sanctum::actingAs($user);

        // Filter: Rating >= 4.5
        $response = $this->getJson('/api/restaurants?min_rating=4.5');
        $response->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'Close Bistro');

        // Filter: Distance <= 2.0 km
        $response = $this->getJson('/api/restaurants?max_distance=2.0');
        $response->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'Close Bistro');

        // Filter: Rating >= 4.0 and Distance <= 5.0 km
        $response = $this->getJson('/api/restaurants?min_rating=4.0&max_distance=5.0');
        $response->assertStatus(200)
            ->assertJsonCount(2, 'data');
    }

    /**
     * Test filtering food menu items by price ranges and category.
     */
    public function test_user_can_filter_menu_items_by_price_and_food_category(): void
    {
        $restaurant = Restaurant::factory()->create();

        // Menu Item 1: Appetizer ($4.50)
        MenuItem::factory()->create([
            'restaurant_id' => $restaurant->id,
            'name' => 'Edamame',
            'price' => 4.50,
            'category' => 'Appetizer',
        ]);

        // Menu Item 2: Main Course ($8.50)
        MenuItem::factory()->create([
            'restaurant_id' => $restaurant->id,
            'name' => 'Ramen Noodles',
            'price' => 8.50,
            'category' => 'Main Course',
        ]);

        // Menu Item 3: Dessert ($16.00)
        MenuItem::factory()->create([
            'restaurant_id' => $restaurant->id,
            'name' => 'Large Sundae',
            'price' => 16.00,
            'category' => 'Dessert',
        ]);

        $user = User::factory()->create();
        Sanctum::actingAs($user);

        // Filter: Price between $5.00 and $12.00
        $response = $this->getJson('/api/menu-items?min_price=5.00&max_price=12.00');
        $response->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'Ramen Noodles');

        // Filter: Category 'Appetizer'
        $response = $this->getJson('/api/menu-items?category=Appetizer');
        $response->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'Edamame');
    }

    /**
     * Test filtering food menu items by parent restaurant's distance and rating.
     */
    public function test_user_can_filter_menu_items_by_restaurant_distance_and_rating(): void
    {
        // Restaurant 1: Rating 4.80, Distance 1.50
        $r1 = Restaurant::factory()->create([
            'rating' => 4.80,
            'distance' => 1.50,
        ]);
        MenuItem::factory()->create([
            'restaurant_id' => $r1->id,
            'name' => 'Close Dish',
        ]);

        // Restaurant 2: Rating 4.20, Distance 4.50
        $r2 = Restaurant::factory()->create([
            'rating' => 4.20,
            'distance' => 4.50,
        ]);
        MenuItem::factory()->create([
            'restaurant_id' => $r2->id,
            'name' => 'Far Dish',
        ]);

        $user = User::factory()->create();
        Sanctum::actingAs($user);

        // Filter: Rating of Restaurant >= 4.5
        $response = $this->getJson('/api/menu-items?min_rating=4.5');
        $response->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'Close Dish');

        // Filter: Distance of Restaurant <= 2.0 km
        $response = $this->getJson('/api/menu-items?max_distance=2.0');
        $response->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'Close Dish');
    }
}
