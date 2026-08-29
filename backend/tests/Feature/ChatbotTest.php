<?php

namespace Tests\Feature;

use App\Models\MenuItem;
use App\Models\Restaurant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ChatbotTest extends TestCase
{
    use RefreshDatabase;

    /**
     * Test that guest users cannot access the chatbot.
     */
    public function test_unauthenticated_user_cannot_access_chatbot(): void
    {
        $response = $this->postJson('/api/chatbot', [
            'message' => 'Saya ingin makanan pedas',
        ]);

        $response->assertStatus(401);
    }

    /**
     * Test that authenticated users can query chatbot and get keyword-based fallback items.
     */
    public function test_authenticated_user_can_query_chatbot_and_get_fallback_recommendations(): void
    {
        $restaurant = Restaurant::factory()->create();
        
        // Create matching item
        $spicyItem = MenuItem::factory()->create([
            'restaurant_id' => $restaurant->id,
            'name' => 'Ayam Geprek Pedas',
            'description' => 'Crispy chicken with spicy chili sambal.',
            'is_available' => true,
        ]);

        // Create non-matching item
        $sweetItem = MenuItem::factory()->create([
            'restaurant_id' => $restaurant->id,
            'name' => 'Strawberry Donut',
            'description' => 'Sweet glazed donut with strawberries.',
            'is_available' => true,
        ]);

        $user = User::factory()->create();
        Sanctum::actingAs($user);

        // Search for spicy food
        $response = $this->postJson('/api/chatbot', [
            'message' => 'Saya ingin makanan pedas',
        ]);

        $response->assertStatus(200)
            ->assertJsonStructure([
                'status',
                'message',
                'menu_items' => [
                    '*' => [
                        'id',
                        'name',
                        'description',
                        'price',
                        'is_available',
                        'restaurant' => [
                            'id',
                            'name',
                        ]
                    ]
                ]
            ]);

        // Assert that the spicy item is recommended and not the sweet one
        $menuItems = $response->json('menu_items');
        $this->assertCount(1, $menuItems);
        $this->assertEquals('Ayam Geprek Pedas', $menuItems[0]['name']);
    }

    /**
     * Test that chatbot returns general recommendations when no keyword match is found.
     */
    public function test_chatbot_returns_general_recommendations_when_no_match_found(): void
    {
        $restaurant = Restaurant::factory()->create();
        
        $item = MenuItem::factory()->create([
            'restaurant_id' => $restaurant->id,
            'name' => 'Spicy Tuna Roll',
            'is_available' => true,
        ]);

        $user = User::factory()->create();
        Sanctum::actingAs($user);

        // Search for something that doesn't match any keyword
        $response = $this->postJson('/api/chatbot', [
            'message' => 'apakah ada rekomendasi makanan luar angkasa?',
        ]);

        $response->assertStatus(200)
            ->assertJsonStructure([
                'status',
                'message',
                'menu_items'
            ]);

        // Should return general items as fallback
        $menuItems = $response->json('menu_items');
        $this->assertNotEmpty($menuItems);
        $this->assertStringContainsString('tidak menemukan menu yang secara spesifik cocok', $response->json('message'));
    }

    /**
     * Test that diet query returns healthy food recommendations.
     */
    public function test_authenticated_user_can_query_diet_and_get_healthy_recommendations(): void
    {
        $restaurant = Restaurant::factory()->create();
        
        $healthyItem = MenuItem::factory()->create([
            'restaurant_id' => $restaurant->id,
            'name' => 'Avocado Quinoa Salad',
            'description' => 'Super healthy organic salad.',
            'is_available' => true,
        ]);

        $burgerItem = MenuItem::factory()->create([
            'restaurant_id' => $restaurant->id,
            'name' => 'Fatty Beef Burger',
            'is_available' => true,
        ]);

        $user = User::factory()->create();
        Sanctum::actingAs($user);

        // Search for diet food
        $response = $this->postJson('/api/chatbot', [
            'message' => 'Saya sedang diet',
        ]);

        $response->assertStatus(200);

        // Assert healthy item is recommended
        $menuItems = $response->json('menu_items');
        $this->assertCount(1, $menuItems);
        $this->assertEquals('Avocado Quinoa Salad', $menuItems[0]['name']);
        
        // Assert customized diet message is returned
        $this->assertStringContainsString('makanan sehat dan rendah kalori', $response->json('message'));
        $this->assertStringContainsString('program diet Anda', $response->json('message'));
    }
}
