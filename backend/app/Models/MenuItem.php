<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Attributes\Fillable;

#[Fillable([
    'restaurant_id',
    'name',
    'slug',
    'description',
    'price',
    'image_url',
    'is_available',
    'category'
])]
class MenuItem extends Model
{
    use HasFactory;

    protected $appends = ['flash_sale_price', 'active_flash_sale'];

    /**
     * Relationship to the parent Restaurant.
     */
    public function restaurant()
    {
        return $this->belongsTo(Restaurant::class);
    }

    /**
     * Relationship to the users who have wishlisted this food item.
     */
    public function favoritedBy()
    {
        return $this->belongsToMany(User::class, 'wishlists')->withTimestamps();
    }

    /**
     * Relationship to flash sales.
     */
    public function flashSales()
    {
        return $this->hasMany(FlashSale::class);
    }

    /**
     * Getter for flash sale price if active.
     */
    public function getFlashSalePriceAttribute()
    {
        $active = $this->getActiveFlashSale();
        return $active ? floatval($active->flash_sale_price) : null;
    }

    /**
     * Getter for active flash sale model details.
     */
    public function getActiveFlashSaleAttribute()
    {
        return $this->getActiveFlashSale();
    }

    private function getActiveFlashSale()
    {
        if (isset($this->attributes['active_flash_sale_cached'])) {
            return $this->attributes['active_flash_sale_cached'];
        }

        $localNow = now('Asia/Jakarta')->format('Y-m-d H:i:s');
        $active = FlashSale::where('menu_item_id', $this->id)
            ->where('status', 'approved')
            ->where('start_time', '<=', $localNow)
            ->where('end_time', '>=', $localNow)
            ->first();

        $this->attributes['active_flash_sale_cached'] = $active;
        return $active;
    }
}
