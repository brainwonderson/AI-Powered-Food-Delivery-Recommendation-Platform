<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;

class ProfileController extends Controller
{
    /**
     * Update the authenticated user's profile.
     */
    public function updateProfile(Request $request)
    {
        $user = $request->user();

        // Validate name, email, optional password, and optional avatar file
        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:255',
            'email' => [
                'required',
                'string',
                'email',
                'max:255',
                Rule::unique('users')->ignore($user->id),
            ],
            'avatar' => 'nullable|image|mimes:jpeg,png,jpg,gif,svg|max:2048',
            'password' => 'nullable|string|min:8|confirmed',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation error',
                'errors' => $validator->errors()
            ], 422);
        }

        // Handle avatar upload if a file is present
        if ($request->hasFile('avatar')) {
            // Delete old custom avatar from storage if exists
            if ($user->avatar && str_contains($user->avatar, 'storage/avatars/')) {
                $parsedUrl = parse_url($user->avatar);
                if (isset($parsedUrl['path'])) {
                    // Extract relative file path inside public disk (e.g. 'avatars/filename.png')
                    $relativePath = str_replace('/storage/', '', $parsedUrl['path']);
                    Storage::disk('public')->delete($relativePath);
                }
            }

            // Save new avatar file
            $file = $request->file('avatar');
            $filename = time() . '_' . uniqid() . '.' . $file->getClientOriginalExtension();
            $path = $file->storeAs('avatars', $filename, 'public');
            
            // Save absolute asset URL for frontend consumption
            $user->avatar = asset('storage/' . $path);
        }

        $user->name = $request->name;
        $user->email = $request->email;

        // Change password only if provided
        if (!empty($request->password)) {
            $user->password = Hash::make($request->password);
        }

        $user->save();

        return response()->json([
            'status' => 'success',
            'message' => 'Profile updated successfully',
            'data' => $user
        ]);
    }
}
