<?php

namespace Tests\Feature;

use App\Models\CartItem;
use App\Models\MenuItem;
use App\Models\Restaurant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RestaurantGpsDistanceTest extends TestCase
{
    use RefreshDatabase;

    public function test_restaurants_and_menu_items_are_filtered_by_coordinates_not_static_distance(): void
    {
        $nearRestaurant = Restaurant::factory()->create([
            'latitude' => 0,
            'longitude' => 0,
            'distance' => 50,
        ]);
        $farRestaurant = Restaurant::factory()->create([
            'latitude' => 0,
            'longitude' => 2,
            'distance' => 0,
        ]);
        $nearMenuItem = MenuItem::factory()->for($nearRestaurant)->create();
        MenuItem::factory()->for($farRestaurant)->create();
        $user = User::factory()->create();

        $this->actingAs($user, 'sanctum')
            ->getJson('/api/restaurants?latitude=0&longitude=0&max_distance=1')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $nearRestaurant->id);

        $this->actingAs($user, 'sanctum')
            ->getJson('/api/menu-items?latitude=0&longitude=0&max_distance=1')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $nearMenuItem->id);
    }

    public function test_distance_filter_requires_customer_coordinates(): void
    {
        $this->actingAs(User::factory()->create(), 'sanctum')
            ->getJson('/api/restaurants?max_distance=5')
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['latitude', 'longitude']);
    }

    public function test_cart_uses_gps_distance_for_delivery_fee_and_marks_missing_distance_unavailable(): void
    {
        $user = User::factory()->create();
        $restaurant = Restaurant::factory()->create([
            'latitude' => 0,
            'longitude' => 0,
        ]);
        $menuItem = MenuItem::factory()->for($restaurant)->create(['price' => 10]);
        CartItem::create([
            'user_id' => $user->id,
            'menu_item_id' => $menuItem->id,
            'quantity' => 1,
        ]);

        $this->actingAs($user, 'sanctum')
            ->getJson('/api/cart?latitude=0&longitude=1')
            ->assertOk()
            ->assertJsonPath('data.summary.delivery_distance_km', 111.2)
            ->assertJsonPath('data.summary.delivery_fee', 57.6);

        $this->actingAs($user, 'sanctum')
            ->getJson('/api/cart')
            ->assertOk()
            ->assertJsonPath('data.summary.delivery_fee', null)
            ->assertJsonPath('data.summary.grand_total', null);
    }

    public function test_checkout_requires_customer_coordinates_and_calculates_fee_from_them(): void
    {
        $user = User::factory()->create();
        $restaurant = Restaurant::factory()->create([
            'latitude' => 0,
            'longitude' => 0,
            'distance' => 50,
        ]);
        $menuItem = MenuItem::factory()->for($restaurant)->create(['price' => 10]);
        CartItem::create([
            'user_id' => $user->id,
            'menu_item_id' => $menuItem->id,
            'quantity' => 1,
        ]);
        $this->actingAs($user, 'sanctum');

        $this->postJson('/api/orders', [
            'delivery_address' => '1 Example Street',
            'payment_method' => 'Cash on Delivery',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['latitude', 'longitude']);

        $this->postJson('/api/orders', [
            'delivery_address' => '1 Example Street',
            'payment_method' => 'Cash on Delivery',
            'latitude' => 0,
            'longitude' => 1,
        ])->assertCreated()
            ->assertJsonPath('data.delivery_fee', 57.6);
    }
}
