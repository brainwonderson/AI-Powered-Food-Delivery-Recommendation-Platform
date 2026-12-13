<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Attributes\Fillable;

#[Fillable([
    'restaurant_id',
    'code',
    'discount_type',
    'discount_value',
    'min_order_amount',
    'is_active'
])]
class Promo extends Model
{
    use HasFactory;

    /**
     * Relationship to the parent Restaurant.
     */
    public function restaurant()
    {
        return $this->belongsTo(Restaurant::class);
    }
}
