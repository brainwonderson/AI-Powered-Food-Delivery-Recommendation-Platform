<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Attributes\Fillable;

#[Fillable([
    'user_id',
    'title',
    'message',
    'type',
    'is_read',
    'data'
])]
class Notification extends Model
{
    use HasFactory;

    protected $casts = [
        'is_read' => 'boolean',
        'data' => 'array',
    ];

    /**
     * Relationship to the user who receives the notification.
     */
    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
