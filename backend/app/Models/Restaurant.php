<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Attributes\Fillable;

#[Fillable([
    'user_id',
    'name',
    'slug',
    'description',
    'category',
    'address',
    'latitude',
    'longitude',
    'rating',
    'distance',
    'image_url',
    'is_active'
])]
class Restaurant extends Model
{
    use HasFactory;

    /**
     * Relationship to the owning User (the Seller).
     */
    public function owner()
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    /**
     * Relationship to the menu items (dishes) of the restaurant.
     */
    public function menuItems()
    {
        return $this->hasMany(MenuItem::class);
    }

    /**
     * Relationship to the reviews given to the restaurant.
     */
    public function reviews()
    {
        return $this->hasMany(Review::class);
    }

    /**
     * Get the route key name for Laravel routing (allows using slug instead of ID).
     */
    public function getRouteKeyName(): string
    {
        return 'slug';
    }
}
