<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Attributes\Fillable;

#[Fillable([
    'title',
    'image_url',
    'link_url',
    'is_active'
])]
class Banner extends Model
{
    use HasFactory;

    protected $casts = [
        'is_active' => 'boolean'
    ];
}
