<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Attributes\Fillable;

#[Fillable([
    'user_id',
    'restaurant_id',
    'order_id',
    'rating',
    'comment'
])]
class Review extends Model
{
    use HasFactory;

    /**
     * Relationship back to the User.
     */
    public function user()
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Relationship to the Restaurant.
     */
    public function restaurant()
    {
        return $this->belongsTo(Restaurant::class);
    }

    /**
     * Relationship back to the Order.
     */
    public function order()
    {
        return $this->belongsTo(Order::class);
    }
}
