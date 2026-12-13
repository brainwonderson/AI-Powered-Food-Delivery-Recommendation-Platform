<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Attributes\Fillable;

#[Fillable([
    'user_id',
    'restaurant_id',
    'delivery_address',
    'payment_method',
    'promo_code',
    'status',
    'subtotal',
    'discount_amount',
    'delivery_fee',
    'grand_total'
])]
class Order extends Model
{
    use HasFactory;

    /**
     * Relationship to the User who placed the order.
     */
    public function user()
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Relationship to the Restaurant from which the order was placed.
     */
    public function restaurant()
    {
        return $this->belongsTo(Restaurant::class);
    }

    /**
     * Relationship to the items contained in this order.
     */
    public function orderItems()
    {
        return $this->hasMany(OrderItem::class);
    }

    /**
     * Relationship to the review given for this order.
     */
    public function review()
    {
        return $this->hasOne(Review::class);
    }
}
