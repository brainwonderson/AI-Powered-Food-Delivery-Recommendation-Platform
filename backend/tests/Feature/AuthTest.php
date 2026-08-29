<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\Restaurant;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    /**
     * Test successful user registration.
     */
    public function test_user_can_register_via_email(): void
    {
        $response = $this->postJson('/api/register', [
            'name' => 'John Doe',
            'email' => 'john@example.com',
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ]);

        $response->assertStatus(201)
            ->assertJsonStructure([
                'status',
                'message',
                'data' => [
                    'user' => ['id', 'name', 'email', 'created_at', 'updated_at'],
                    'token',
                    'token_type'
                ]
            ]);

        $this->assertDatabaseHas('users', [
            'email' => 'john@example.com',
            'name' => 'John Doe',
        ]);
    }

    /**
     * Test user registration validation rules.
     */
    public function test_user_cannot_register_with_existing_email(): void
    {
        User::factory()->create([
            'email' => 'john@example.com',
        ]);

        $response = $this->postJson('/api/register', [
            'name' => 'Jane Doe',
            'email' => 'john@example.com',
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['email']);
    }

    /**
     * Test successful credentials login.
     */
    public function test_user_can_login_via_email(): void
    {
        $user = User::factory()->create([
            'email' => 'test@example.com',
            'password' => Hash::make('secretpassword'),
        ]);

        $response = $this->postJson('/api/login', [
            'email' => 'test@example.com',
            'password' => 'secretpassword',
        ]);

        $response->assertStatus(200)
            ->assertJsonStructure([
                'status',
                'message',
                'data' => [
                    'user' => ['id', 'name', 'email'],
                    'token',
                    'token_type'
                ]
            ]);
    }

    /**
     * Test invalid login credentials.
     */
    public function test_user_cannot_login_with_invalid_credentials(): void
    {
        User::factory()->create([
            'email' => 'test@example.com',
            'password' => Hash::make('secretpassword'),
        ]);

        $response = $this->postJson('/api/login', [
            'email' => 'test@example.com',
            'password' => 'wrongpassword',
        ]);

        $response->assertStatus(401)
            ->assertJson([
                'status' => 'error',
                'message' => 'Invalid login credentials',
            ]);
    }

    /**
     * Test retrieving the authenticated user profile.
     */
    public function test_user_can_fetch_profile(): void
    {
        $user = User::factory()->create();
        $token = $user->createToken('test_token')->plainTextToken;

        $response = $this->withHeaders([
            'Authorization' => 'Bearer ' . $token,
        ])->getJson('/api/user');

        $response->assertStatus(200)
            ->assertJson([
                'status' => 'success',
                'data' => [
                    'id' => $user->id,
                    'email' => $user->email,
                ]
            ]);
    }

    /**
     * Test user logout.
     */
    public function test_user_can_logout(): void
    {
        $user = User::factory()->create();
        $token = $user->createToken('test_token')->plainTextToken;

        $response = $this->withHeaders([
            'Authorization' => 'Bearer ' . $token,
        ])->postJson('/api/logout');

        $response->assertStatus(200)
            ->assertJson([
                'status' => 'success',
                'message' => 'Logged out successfully',
            ]);

        // Assert token is revoked
        $this->assertEquals(0, $user->tokens()->count());
    }

    /**
     * Test successful registration as a restaurant owner.
     */
    public function test_user_can_register_as_restaurant_owner(): void
    {
        $response = $this->postJson('/api/register', [
            'name' => 'Pizza Owner',
            'email' => 'pizza@restaurant.com',
            'password' => 'password123',
            'password_confirmation' => 'password123',
            'role' => 'restaurant',
            'restaurant_name' => 'Gourmet Pizza',
            'restaurant_category' => 'Italian',
        ]);

        $response->assertStatus(201)
            ->assertJsonStructure([
                'status',
                'message',
                'data' => [
                    'user' => [
                        'id',
                        'name',
                        'email',
                        'role',
                        'restaurant' => [
                            'id',
                            'name',
                            'category',
                        ]
                    ],
                    'token',
                ]
            ])
            ->assertJsonPath('data.user.role', 'restaurant')
            ->assertJsonPath('data.user.restaurant.name', 'Gourmet Pizza');

        $this->assertDatabaseHas('users', [
            'email' => 'pizza@restaurant.com',
            'role' => 'restaurant',
        ]);

        $this->assertDatabaseHas('restaurants', [
            'name' => 'Gourmet Pizza',
            'category' => 'Italian',
        ]);
    }

    /**
     * Test validation rules for restaurant registration.
     */
    public function test_restaurant_registration_validation_rules(): void
    {
        // Missing restaurant details
        $response = $this->postJson('/api/register', [
            'name' => 'Pizza Owner',
            'email' => 'pizza@restaurant.com',
            'password' => 'password123',
            'password_confirmation' => 'password123',
            'role' => 'restaurant',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['restaurant_name', 'restaurant_category']);
    }
}
