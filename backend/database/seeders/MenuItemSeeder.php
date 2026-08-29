<?php

namespace Database\Seeders;

use App\Models\MenuItem;
use App\Models\Restaurant;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class MenuItemSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $menuItems = [
            'sushi-master' => [
                [
                    'name' => 'Spicy Tuna Roll',
                    'description' => 'Spicy tuna, cucumber, and avocado, rolled in seaweed and sesame seeds, drizzled with sriracha mayo.',
                    'price' => 12.99,
                    'image_url' => 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?w=600&auto=format&fit=crop&q=60',
                    'category' => 'Appetizer',
                ],
                [
                    'name' => 'Salmon Nigiri',
                    'description' => 'Fresh, premium slices of raw Atlantic salmon served over seasoned sushi rice blocks.',
                    'price' => 14.50,
                    'image_url' => 'https://images.unsplash.com/photo-1611143669185-af224c5e3252?w=600&auto=format&fit=crop&q=60',
                    'category' => 'Main Course',
                ]
            ],
            'pizza-bella' => [
                [
                    'name' => 'Margherita Pizza',
                    'description' => 'Classic Neapolitan pizza with san marzano tomato sauce, fresh buffalo mozzarella, fresh basil, and extra virgin olive oil.',
                    'price' => 13.99,
                    'image_url' => 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=600&auto=format&fit=crop&q=60',
                    'category' => 'Main Course',
                ],
                [
                    'name' => 'Pepperoni Supreme',
                    'description' => 'Crispy cups of spicy pepperoni, mozzarella cheese, and rich marinara sauce on a hand-tossed crust.',
                    'price' => 15.99,
                    'image_url' => 'https://images.unsplash.com/photo-1628840042765-356cda07504e?w=600&auto=format&fit=crop&q=60',
                    'category' => 'Main Course',
                ]
            ],
            'burger-joint' => [
                [
                    'name' => 'Classic Smash Burger',
                    'description' => 'Two thin smashed beef patties, melted American cheese, pickles, and our signature burger sauce on a toasted brioche bun.',
                    'price' => 10.99,
                    'image_url' => 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600&auto=format&fit=crop&q=60',
                    'category' => 'Main Course',
                ],
                [
                    'name' => 'Truffle Parmesan Fries',
                    'description' => 'Golden shoestring fries tossed in white truffle oil, grated parmesan cheese, and chopped fresh parsley.',
                    'price' => 5.99,
                    'image_url' => 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=600&auto=format&fit=crop&q=60',
                    'category' => 'Appetizer',
                ]
            ],
            'healthy-greens' => [
                [
                    'name' => 'Avocado Quinoa Salad',
                    'description' => 'Fresh mixed baby greens, sliced avocado, organic quinoa, cherry tomatoes, cucumbers, and a lemon herb vinaigrette.',
                    'price' => 11.50,
                    'image_url' => 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=600&auto=format&fit=crop&q=60',
                    'category' => 'Main Course',
                ],
                [
                    'name' => 'Green Detox Smoothie',
                    'description' => 'A refreshing blend of organic baby spinach, green apples, banana, ginger, and coconut water.',
                    'price' => 6.50,
                    'image_url' => 'https://images.unsplash.com/photo-1610970881699-44a55b4cfd87?w=600&auto=format&fit=crop&q=60',
                    'category' => 'Drink',
                ]
            ],
            'spice-palace' => [
                [
                    'name' => 'Chicken Tikka Masala',
                    'description' => 'Tender clay-oven roasted chicken chunks cooked in a rich, creamy, spiced tomato curry sauce.',
                    'price' => 14.99,
                    'image_url' => 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=600&auto=format&fit=crop&q=60',
                    'category' => 'Main Course',
                ],
                [
                    'name' => 'Butter Naan Basket',
                    'description' => 'A selection of traditional, fluffy flatbreads baked fresh in tandoor clay ovens and brushed with melted butter.',
                    'price' => 4.99,
                    'image_url' => 'https://images.unsplash.com/photo-1601050690597-df056fb4ce78?w=600&auto=format&fit=crop&q=60',
                    'category' => 'Appetizer',
                ]
            ],
            'sweet-retreat' => [
                [
                    'name' => 'Chocolate Glazed Donut',
                    'description' => 'Fluffy, fresh yeast donut covered in a rich dark chocolate glaze and rainbow sprinkles.',
                    'price' => 3.50,
                    'image_url' => 'https://images.unsplash.com/photo-1612240498936-65f5101365d2?w=600&auto=format&fit=crop&q=60',
                    'category' => 'Dessert',
                ],
                [
                    'name' => 'Strawberry Cheesecake',
                    'description' => 'Creamy New York style cheesecake topped with a sweet strawberry compote and a buttery graham cracker crust.',
                    'price' => 6.99,
                    'image_url' => 'https://images.unsplash.com/photo-1533134242443-d4fd215305ad?w=600&auto=format&fit=crop&q=60',
                    'category' => 'Dessert',
                ]
            ],
            'dragon-wok' => [
                [
                    'name' => 'Kung Pao Chicken',
                    'description' => 'Stir-fried chicken breast cubes with crunchy peanuts, bell peppers, chili pepper pods, and a savory, spicy sauce.',
                    'price' => 12.50,
                    'image_url' => 'https://images.unsplash.com/photo-1525755662778-989d0524087e?w=600&auto=format&fit=crop&q=60',
                    'category' => 'Main Course',
                ],
                [
                    'name' => 'Steamed Shrimp Dim Sum',
                    'description' => 'Handmade dumplings filled with fresh, juicy minced shrimp and steamed in traditional bamboo baskets.',
                    'price' => 7.99,
                    'image_url' => 'https://images.unsplash.com/photo-1563245372-f21724e3856d?w=600&auto=format&fit=crop&q=60',
                    'category' => 'Appetizer',
                ]
            ],
            'taco-fiesta' => [
                [
                    'name' => 'Birria Beef Tacos',
                    'description' => 'Three corn tortillas loaded with slow-cooked shredded beef and melted cheese, served with warm consommé broth for dipping.',
                    'price' => 11.99,
                    'image_url' => 'https://images.unsplash.com/photo-1565299585323-38d6b0865b47?w=600&auto=format&fit=crop&q=60',
                    'category' => 'Main Course',
                ],
                [
                    'name' => 'Loaded Chicken Quesadilla',
                    'description' => 'Large toasted flour tortilla stuffed with grilled spiced chicken breast, melted monterey jack cheese, and fresh pico de gallo.',
                    'price' => 12.99,
                    'image_url' => 'https://images.unsplash.com/photo-1615870216519-2f9fa575fa5c?w=600&auto=format&fit=crop&q=60',
                    'category' => 'Main Course',
                ]
            ],
            'warung-indo' => [
                [
                    'name' => 'Ayam Geprek',
                    'description' => 'Crispy fried chicken crushed with garlic and chili sambal, served with hot rice.',
                    'price' => 5.50,
                    'image_url' => 'https://images.unsplash.com/photo-1541518763669-27fef04b14ea?w=600&auto=format&fit=crop&q=60',
                    'category' => 'Main Course',
                ],
                [
                    'name' => 'Ayam Bakar',
                    'description' => 'Sweet soy marinated grilled chicken served with sambal and cucumber slices.',
                    'price' => 6.00,
                    'image_url' => 'https://images.unsplash.com/photo-1598515214211-89d3e73ae83b?w=600&auto=format&fit=crop&q=60',
                    'category' => 'Main Course',
                ],
                [
                    'name' => 'Chicken Katsu',
                    'description' => 'Crispy breaded chicken cutlet served with curry sauce and shredded cabbage.',
                    'price' => 7.00,
                    'image_url' => 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&auto=format&fit=crop&q=60',
                    'category' => 'Main Course',
                ],
                [
                    'name' => 'Chicken Rice',
                    'description' => 'Fragrant chicken rice served with poached chicken, chili sauce, and chicken broth.',
                    'price' => 6.50,
                    'image_url' => 'https://images.unsplash.com/photo-1512058564366-18510be2db19?w=600&auto=format&fit=crop&q=60',
                    'category' => 'Main Course',
                ],
            ]
        ];

        foreach ($menuItems as $restaurantSlug => $items) {
            $restaurant = Restaurant::where('slug', $restaurantSlug)->first();
            if ($restaurant) {
                foreach ($items as $item) {
                    MenuItem::updateOrCreate(
                        [
                            'restaurant_id' => $restaurant->id,
                            'slug' => Str::slug($item['name']),
                        ],
                        [
                            'name' => $item['name'],
                            'description' => $item['description'],
                            'price' => $item['price'],
                            'image_url' => $item['image_url'],
                            'category' => $item['category'],
                            'is_available' => true,
                        ]
                    );
                }
            }
        }
    }
}
