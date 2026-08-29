<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\Restaurant;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Google_Client;

class AuthController extends Controller
{
    /**
     * Register a new user.
     */
    public function register(Request $request)
    {
        $validationRules = [
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users',
            'password' => 'required|string|min:8|confirmed',
            'role' => 'nullable|string|in:customer,restaurant',
        ];

        if ($request->role === 'restaurant') {
            $validationRules['restaurant_name'] = 'required|string|max:255';
            $validationRules['restaurant_category'] = 'required|string|max:255';
        }

        $validator = Validator::make($request->all(), $validationRules);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation error',
                'errors' => $validator->errors()
            ], 422);
        }

        $user = User::create([
            'name' => $request->name,
            'email' => $request->email,
            'password' => Hash::make($request->password),
            'role' => $request->role ?? 'customer',
        ]);

        if ($user->role === 'restaurant') {
            Restaurant::create([
                'user_id' => $user->id,
                'name' => $request->restaurant_name,
                'slug' => Str::slug($request->restaurant_name),
                'description' => 'Welcome to ' . $request->restaurant_name . '! Freshly registered restaurant ready to serve you.',
                'category' => $request->restaurant_category,
                'address' => $request->restaurant_address ?? 'Address pending',
                'rating' => 5.0,
                'distance' => rand(10, 50) / 10,
                'image_url' => 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=600&auto=format&fit=crop&q=60',
                'is_active' => true
            ]);

            // Eager-load relationship for response
            $user->load('restaurant.menuItems');
        }

        $token = $user->createToken('auth_token')->plainTextToken;

        return response()->json([
            'status' => 'success',
            'message' => 'User registered successfully',
            'data' => [
                'user' => $user,
                'token' => $token,
                'token_type' => 'Bearer'
            ]
        ], 201);
    }

    /**
     * Log in an existing user.
     */
    public function login(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'email' => 'required|string|email',
            'password' => 'required|string',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation error',
                'errors' => $validator->errors()
            ], 422);
        }

        if (!Auth::attempt($request->only('email', 'password'))) {
            return response()->json([
                'status' => 'error',
                'message' => 'Invalid login credentials'
            ], 401);
        }

        $user = User::where('email', $request->email)->firstOrFail();
        if ($user->role === 'restaurant') {
            $user->load('restaurant.menuItems');
        }
        $token = $user->createToken('auth_token')->plainTextToken;

        return response()->json([
            'status' => 'success',
            'message' => 'Logged in successfully',
            'data' => [
                'user' => $user,
                'token' => $token,
                'token_type' => 'Bearer'
            ]
        ]);
    }

    /**
     * Log in or register via Google.
     */
    public function googleLogin(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'id_token' => 'required|string',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation error',
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            $clientId = env('GOOGLE_CLIENT_ID');
            $client = new Google_Client(['client_id' => $clientId]);
            
            // Verify ID Token with Google OAuth API
            $payload = $client->verifyIdToken($request->id_token);
            
            if ($payload) {
                $googleId = $payload['sub'];
                $email = $payload['email'];
                $name = $payload['name'];
                $avatar = $payload['picture'] ?? null;

                // Find user by Google ID or by email
                $user = User::where('google_id', $googleId)
                            ->orWhere('email', $email)
                            ->first();

                if (!$user) {
                    // Create a new user (with nullable password since they login with Google)
                    $user = User::create([
                        'name' => $name,
                        'email' => $email,
                        'google_id' => $googleId,
                        'avatar' => $avatar,
                    ]);
                } else {
                    // Update Google information if user registered via email previously
                    $updated = false;
                    if (empty($user->google_id)) {
                        $user->google_id = $googleId;
                        $updated = true;
                    }
                    if (empty($user->avatar) && $avatar) {
                        $user->avatar = $avatar;
                        $updated = true;
                    }
                    if ($updated) {
                        $user->save();
                    }
                }

                if ($user->role === 'restaurant') {
                    $user->load('restaurant.menuItems');
                }

                $token = $user->createToken('auth_token')->plainTextToken;

                return response()->json([
                    'status' => 'success',
                    'message' => 'Google authentication successful',
                    'data' => [
                        'user' => $user,
                        'token' => $token,
                        'token_type' => 'Bearer'
                    ]
                ]);
            } else {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Invalid Google ID token'
                ], 401);
            }
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Google verification failed: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Log out the current user.
     */
    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Logged out successfully'
        ]);
    }
}
