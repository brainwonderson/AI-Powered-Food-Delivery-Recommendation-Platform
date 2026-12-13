<?php

namespace Database\Seeders;

use App\Models\Restaurant;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class RestaurantSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $restaurants = [
            [
                'name' => 'Sushi Master',
                'description' => 'Premium, fresh sushi and traditional Japanese cuisine prepared by master chefs.',
                'category' => 'Japanese',
                'address' => 'Tokyo St. No. 42, Culinary District',
                'rating' => 4.90,
                'distance' => 2.50,
                'image_url' => 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?w=600&auto=format&fit=crop&q=60',
                'latitude' => -6.189281,
                'longitude' => 106.821381,
            ],
            [
                'name' => 'Pizza Bella',
                'description' => 'Authentic wood-fired Neapolitan pizzas made with imported Italian ingredients.',
                'category' => 'Italian',
                'address' => 'Roma Ave. No. 15, Downtown',
                'rating' => 4.80,
                'distance' => 1.20,
                'image_url' => 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=600&auto=format&fit=crop&q=60',
                'latitude' => -6.195029,
                'longitude' => 106.811200,
            ],
            [
                'name' => 'Burger Joint',
                'description' => 'Gourmet smashed beef burgers, crispy double-fried fries, and artisanal milkshakes.',
                'category' => 'Burgers',
                'address' => 'Broadway Boulevard No. 8, West Side',
                'rating' => 4.70,
                'distance' => 4.20,
                'image_url' => 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600&auto=format&fit=crop&q=60',
                'latitude' => -6.210482,
                'longitude' => 106.800537,
            ],
            [
                'name' => 'Healthy Greens',
                'description' => 'Organic, nutrient-rich salads, fresh cold-pressed juices, and healthy vegan bowls.',
                'category' => 'Healthy',
                'address' => 'Garden Alley No. 3, Eco Park',
                'rating' => 4.65,
                'distance' => 0.80,
                'image_url' => 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=600&auto=format&fit=crop&q=60',
                'latitude' => -6.180291,
                'longitude' => 106.828372,
            ],
            [
                'name' => 'Spice Palace',
                'description' => 'Rich, traditional Indian curries, tandoori specialties, and freshly baked garlic naans.',
                'category' => 'Indian',
                'address' => 'Taj Mahal Road No. 104, East Side',
                'rating' => 4.55,
                'distance' => 3.70,
                'image_url' => 'https://images.unsplash.com/photo-1585938338392-50a59970d2ee?w=600&auto=format&fit=crop&q=60',
                'latitude' => -6.220194,
                'longitude' => 106.840291,
            ],
            [
                'name' => 'Sweet Retreat',
                'description' => 'Heavenly glazed donuts, custom French pastries, and premium espresso drinks.',
                'category' => 'Desserts',
                'address' => 'Sugar St. No. 7, Pastry Lane',
                'rating' => 4.50,
                'distance' => 1.50,
                'image_url' => 'https://images.unsplash.com/photo-1551024601-bec78aea704b?w=600&auto=format&fit=crop&q=60',
                'latitude' => -6.191200,
                'longitude' => 106.831500,
            ],
            [
                'name' => 'Dragon Wok',
                'description' => 'Authentic, sizzling stir-fries, handmade dim sum, and classic Peking duck.',
                'category' => 'Chinese',
                'address' => 'Chinatown Central No. 88, Market Area',
                'rating' => 4.45,
                'distance' => 5.00,
                'image_url' => 'https://images.unsplash.com/photo-1525755662778-989d0524087e?w=600&auto=format&fit=crop&q=60',
                'latitude' => -6.170281,
                'longitude' => 106.815000,
            ],
            [
                'name' => 'Taco Fiesta',
                'description' => 'Vibrant Mexican street tacos, fresh handmade guacamole, and loaded burritos.',
                'category' => 'Mexican',
                'address' => 'Cancun Lane No. 19, Sunny Plaza',
                'rating' => 4.60,
                'distance' => 2.80,
                'image_url' => 'https://images.unsplash.com/photo-1565299585323-38d6b0865b47?w=600&auto=format&fit=crop&q=60',
                'latitude' => -6.205200,
                'longitude' => 106.828000,
            ],
            [
                'name' => 'Warung Indo',
                'description' => 'Makanan tradisional Indonesia, ayam geprek pedas, dan hidangan ayam bakar khas nusantara.',
                'category' => 'Indonesian',
                'address' => 'Nusantara St. No. 1, Culinary Plaza',
                'rating' => 4.85,
                'distance' => 1.50,
                'image_url' => 'https://images.unsplash.com/photo-1541518763669-27fef04b14ea?w=600&auto=format&fit=crop&q=60',
                'latitude' => -6.195000,
                'longitude' => 106.825000,
            ],
        ];

        foreach ($restaurants as $restaurant) {
            // Create a seller account for this specific restaurant
            $sellerEmail = strtolower(str_replace(' ', '', $restaurant['name'])) . '@restaurant.com';
            
            $seller = \App\Models\User::updateOrCreate(
                ['email' => $sellerEmail],
                [
                    'name' => $restaurant['name'] . ' Owner',
                    'role' => 'restaurant',
                    'password' => bcrypt('password123'),
                ]
            );

            Restaurant::updateOrCreate(
                ['slug' => Str::slug($restaurant['name'])],
                [
                    'user_id' => $seller->id,
                    'name' => $restaurant['name'],
                    'description' => $restaurant['description'],
                    'category' => $restaurant['category'],
                    'address' => $restaurant['address'],
                    'latitude' => $restaurant['latitude'],
                    'longitude' => $restaurant['longitude'],
                    'rating' => $restaurant['rating'],
                    'distance' => $restaurant['distance'],
                    'image_url' => $restaurant['image_url'],
                    'is_active' => true,
                ]
            );
        }
    }
}
