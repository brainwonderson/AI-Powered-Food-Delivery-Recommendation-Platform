<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ProfileTest extends TestCase
{
    use RefreshDatabase;

    /**
     * Test successful name and email profile updates.
     */
    public function test_user_can_update_name_and_email(): void
    {
        $user = User::factory()->create([
            'name' => 'Old Name',
            'email' => 'old@example.com',
        ]);

        Sanctum::actingAs($user);

        $response = $this->postJson('/api/user/profile', [
            'name' => 'New Name',
            'email' => 'new@example.com',
        ]);

        $response->assertStatus(200)
            ->assertJson([
                'status' => 'success',
                'message' => 'Profile updated successfully',
                'data' => [
                    'name' => 'New Name',
                    'email' => 'new@example.com',
                ]
            ]);

        $this->assertDatabaseHas('users', [
            'id' => $user->id,
            'name' => 'New Name',
            'email' => 'new@example.com',
        ]);
    }

    /**
     * Test successful password changes.
     */
    public function test_user_can_change_password(): void
    {
        $user = User::factory()->create([
            'password' => Hash::make('oldpassword123'),
        ]);

        Sanctum::actingAs($user);

        $response = $this->postJson('/api/user/profile', [
            'name' => $user->name,
            'email' => $user->email,
            'password' => 'newsecurepassword',
            'password_confirmation' => 'newsecurepassword',
        ]);

        $response->assertStatus(200);

        // Fetch refreshed user and verify hashed password
        $user->refresh();
        $this->assertTrue(Hash::check('newsecurepassword', $user->password));
    }

    /**
     * Test custom avatar image upload storage.
     */
    public function test_user_can_upload_avatar(): void
    {
        // Fake public disk
        Storage::fake('public');

        $user = User::factory()->create();
        Sanctum::actingAs($user);

        // Create a fake image file
        $avatarFile = UploadedFile::fake()->image('my_avatar.png', 400, 400);

        $response = $this->postJson('/api/user/profile', [
            'name' => $user->name,
            'email' => $user->email,
            'avatar' => $avatarFile,
        ]);

        $response->assertStatus(200);

        // Verify user model got the public asset URL
        $user->refresh();
        $this->assertNotNull($user->avatar);
        $this->assertStringContainsString('storage/avatars/', $user->avatar);

        // Verify the file was stored on public disk
        $filename = basename($user->avatar);
        Storage::disk('public')->assertExists('avatars/' . $filename);
    }

    /**
     * Test profile updates validation error handlers.
     */
    public function test_validation_errors_prevent_invalid_profile_updates(): void
    {
        $user = User::factory()->create([
            'email' => 'user1@example.com',
        ]);
        $otherUser = User::factory()->create([
            'email' => 'user2@example.com',
        ]);

        Sanctum::actingAs($user);

        // Send missing name and duplicated email
        $response = $this->postJson('/api/user/profile', [
            'name' => '',
            'email' => 'user2@example.com',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['name', 'email']);
    }
}
