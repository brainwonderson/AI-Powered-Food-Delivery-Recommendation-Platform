<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Attributes\Fillable;

#[Fillable([
    'restaurant_id',
    'menu_item_id',
    'flash_sale_price',
    'start_time',
    'end_time',
    'status'
])]
class FlashSale extends Model
{
    use HasFactory;

    /**
     * Relationship to the Restaurant.
     */
    public function restaurant()
    {
        return $this->belongsTo(Restaurant::class);
    }

    /**
     * Relationship to the MenuItem.
     */
    public function menuItem()
    {
        return $this->belongsTo(MenuItem::class);
    }
}
