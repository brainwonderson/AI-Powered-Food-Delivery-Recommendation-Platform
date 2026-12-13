<?php

namespace Database\Factories;

use App\Models\Restaurant;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends \Illuminate\Database\Eloquent\Factories\Factory<\App\Models\Restaurant>
 */
class RestaurantFactory extends Factory
{
    protected $model = Restaurant::class;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $name = $this->faker->unique()->company() . ' Restaurant';
        return [
            'name' => $name,
            'slug' => Str::slug($name),
            'description' => $this->faker->sentence(10),
            'category' => $this->faker->randomElement(['Japanese', 'Italian', 'Burgers', 'Healthy', 'Indian', 'Desserts', 'Chinese', 'Mexican']),
            'address' => $this->faker->address(),
            'rating' => $this->faker->randomFloat(2, 3.5, 5.0),
            'image_url' => 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=600&auto=format&fit=crop&q=60',
            'is_active' => true,
        ];
    }
}
