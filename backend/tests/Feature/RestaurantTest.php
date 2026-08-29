<?php

namespace Tests\Feature;

use App\Models\Restaurant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class RestaurantTest extends TestCase
{
    use RefreshDatabase;

    /**
     * Test listing restaurants as an authenticated user.
     */
    public function test_authenticated_user_can_list_restaurants(): void
    {
        // Seed some active restaurants
        Restaurant::factory()->create([
            'name' => 'Italian Bistro',
            'slug' => 'italian-bistro',
            'category' => 'Italian',
            'is_active' => true,
        ]);

        Restaurant::factory()->create([
            'name' => 'Sushi Bar',
            'slug' => 'sushi-bar',
            'category' => 'Japanese',
            'is_active' => true,
        ]);

        // Create and authenticate user
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $response = $this->getJson('/api/restaurants');

        $response->assertStatus(200)
            ->assertJsonStructure([
                'status',
                'message',
                'data' => [
                    '*' => [
                        'id',
                        'name',
                        'slug',
                        'description',
                        'category',
                        'address',
                        'rating',
                        'image_url',
                        'is_active'
                    ]
                ]
            ])
            ->assertJsonCount(2, 'data');
    }

    /**
     * Test searching restaurants by name or description.
     */
    public function test_authenticated_user_can_search_restaurants(): void
    {
        Restaurant::factory()->create([
            'name' => 'Sushi Master',
            'slug' => 'sushi-master',
            'category' => 'Japanese',
        ]);

        Restaurant::factory()->create([
            'name' => 'Burger Joint',
            'slug' => 'burger-joint',
            'category' => 'Burgers',
        ]);

        $user = User::factory()->create();
        Sanctum::actingAs($user);

        // Search for 'Sushi'
        $response = $this->getJson('/api/restaurants?search=Sushi');

        $response->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'Sushi Master');
    }

    /**
     * Test filtering restaurants by category.
     */
    public function test_authenticated_user_can_filter_restaurants_by_category(): void
    {
        Restaurant::factory()->create([
            'name' => 'Pizza Bella',
            'slug' => 'pizza-bella',
            'category' => 'Italian',
        ]);

        Restaurant::factory()->create([
            'name' => 'Healthy Greens',
            'slug' => 'healthy-greens',
            'category' => 'Healthy',
        ]);

        $user = User::factory()->create();
        Sanctum::actingAs($user);

        // Filter for 'Italian'
        $response = $this->getJson('/api/restaurants?category=Italian');

        $response->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'Pizza Bella');
    }

    /**
     * Test access controls for guest users.
     */
    public function test_unauthenticated_user_cannot_access_restaurants_list(): void
    {
        $response = $this->getJson('/api/restaurants');

        $response->assertStatus(401);
    }
}
