<?php

namespace Tests\Feature;

use App\Models\MenuItem;
use App\Models\Restaurant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MenuItemRestaurantFilterTest extends TestCase
{
    use RefreshDatabase;

    public function test_menu_list_can_be_filtered_by_restaurant(): void
    {
        $user = User::factory()->create();
        $restaurant = Restaurant::factory()->create();
        $otherRestaurant = Restaurant::factory()->create();
        $menuItem = MenuItem::factory()->for($restaurant)->create();
        MenuItem::factory()->for($otherRestaurant)->create();

        $this->actingAs($user, 'sanctum')
            ->getJson('/api/menu-items?restaurant_id=' . $restaurant->id)
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $menuItem->id);
    }
}
