<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // User::factory(10)->create();

        // Create Admin User
        User::factory()->create([
            'name' => 'System Admin',
            'email' => 'admin@example.com',
            'role' => 'admin',
        ]);

        // Create Customer User
        User::factory()->create([
            'name' => 'John Customer',
            'email' => 'customer@example.com',
            'role' => 'customer',
        ]);

        $this->call([
            RestaurantSeeder::class,
            MenuItemSeeder::class,
            OrderSeeder::class,
        ]);
    }
}
