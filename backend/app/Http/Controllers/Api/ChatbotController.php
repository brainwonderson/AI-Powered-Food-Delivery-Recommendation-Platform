<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\MenuItem;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class ChatbotController extends Controller
{
    /**
     * Handle the chatbot query and return response text + matching menu items.
     */
    public function handleChat(Request $request)
    {
        $request->validate([
            'message' => 'required|string|max:500',
        ]);

        $message = $request->input('message');
        $apiKey = env('GEMINI_API_KEY');

        // Fetch all available menu items to match
        $allMenuItems = MenuItem::where('is_available', true)
            ->with('restaurant')
            ->get();

        // 1. Try Gemini API if configured
        if ($apiKey) {
            try {
                $prompt = $this->buildGeminiPrompt($message, $allMenuItems);

                $response = Http::withHeaders([
                    'Content-Type' => 'application/json',
                ])->post("https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key={$apiKey}", [
                    'contents' => [
                        [
                            'parts' => [
                                ['text' => $prompt]
                            ]
                        ]
                    ]
                ]);

                if ($response->successful()) {
                    $result = $response->json();
                    $text = $result['candidates'][0]['content']['parts'][0]['text'] ?? '';
                    
                    // Clean up markdown syntax wrappers if any
                    $cleanText = trim($text);
                    if (str_starts_with($cleanText, '```json')) {
                        $cleanText = substr($cleanText, 7);
                    } elseif (str_starts_with($cleanText, '```')) {
                        $cleanText = substr($cleanText, 3);
                    }
                    if (str_ends_with($cleanText, '```')) {
                        $cleanText = substr($cleanText, 0, -3);
                    }
                    $cleanText = trim($cleanText);

                    $decoded = json_decode($cleanText, true);
                    if (json_last_error() === JSON_ERROR_NONE && isset($decoded['message'])) {
                        $menuItemIds = $decoded['menu_item_ids'] ?? [];
                        
                        $matchingItems = MenuItem::where('is_available', true)
                            ->whereIn('id', $menuItemIds)
                            ->with('restaurant')
                            ->get();

                        if ($matchingItems->isNotEmpty()) {
                            return response()->json([
                                'status' => 'success',
                                'message' => $decoded['message'],
                                'menu_items' => $matchingItems
                            ]);
                        }
                    }
                }
                Log::warning("Gemini response parsing failed or returned empty items. Falling back to local search.");
            } catch (\Exception $e) {
                Log::error("Gemini API error: " . $e->getMessage());
            }
        }

        // 2. Fallback local keyword-based matching
        $query = strtolower($message);
        
        $rules = [
            'pedas' => ['pedas', 'spicy', 'sambal', 'geprek', 'chili', 'tikka', 'pao'],
            'manis' => ['manis', 'sweet', 'donat', 'donut', 'cheesecake', 'dessert', 'cokelat', 'chocolate', 'strawberry'],
            'sehat' => ['sehat', 'healthy', 'salad', 'quinoa', 'avocado', 'smoothie', 'green', 'detox', 'diet', 'kalori', 'low cal', 'fit'],
            'sushi' => ['sushi', 'nigiri', 'tuna', 'salmon', 'dim sum', 'roll'],
            'burger' => ['burger', 'fries', 'kentang', 'smash'],
            'pizza' => ['pizza', 'pepperoni', 'margherita'],
            'taco' => ['taco', 'quesadilla', 'mexican', 'birria'],
            'ayam' => ['ayam', 'chicken', 'katsu', 'geprek', 'tikka', 'kung pao'],
            'minum' => ['minum', 'drink', 'smoothie', 'water', 'air', 'juice'],
        ];

        $matchedCategories = [];
        foreach ($rules as $category => $keywords) {
            foreach ($keywords as $kw) {
                if (str_contains($query, $kw)) {
                    $matchedCategories[] = $category;
                    break;
                }
            }
        }

        $matchingItems = collect();
        if (!empty($matchedCategories)) {
            $matchingItems = MenuItem::where('is_available', true)
                ->where(function($q) use ($matchedCategories, $query) {
                    foreach ($matchedCategories as $cat) {
                        if ($cat == 'pedas') {
                            $q->orWhere('name', 'like', '%spicy%')
                              ->orWhere('name', 'like', '%geprek%')
                              ->orWhere('name', 'like', '%tikka%')
                              ->orWhere('name', 'like', '%kung pao%')
                              ->orWhere('description', 'like', '%spicy%')
                              ->orWhere('description', 'like', '%pedas%')
                              ->orWhere('description', 'like', '%chili%');
                        }
                        if ($cat == 'manis') {
                            $q->orWhere('category', 'Dessert')
                              ->orWhere('name', 'like', '%donut%')
                              ->orWhere('name', 'like', '%cheesecake%')
                              ->orWhere('description', 'like', '%sweet%')
                              ->orWhere('description', 'like', '%chocolate%')
                              ->orWhere('description', 'like', '%glazed%');
                        }
                        if ($cat == 'sehat') {
                            $q->orWhere('name', 'like', '%salad%')
                              ->orWhere('name', 'like', '%quinoa%')
                              ->orWhere('name', 'like', '%green%')
                              ->orWhere('name', 'like', '%detox%')
                              ->orWhere('description', 'like', '%fresh%')
                              ->orWhere('description', 'like', '%quinoa%')
                              ->orWhere('description', 'like', '%organic%');
                        }
                        if ($cat == 'sushi') {
                            $q->orWhere('name', 'like', '%sushi%')
                              ->orWhere('name', 'like', '%nigiri%')
                              ->orWhere('name', 'like', '%roll%')
                              ->orWhere('description', 'like', '%sushi%')
                              ->orWhere('description', 'like', '%seaweed%');
                        }
                        if ($cat == 'burger') {
                            $q->orWhere('name', 'like', '%burger%')
                              ->orWhere('name', 'like', '%fries%')
                              ->orWhere('description', 'like', '%beef patties%')
                              ->orWhere('description', 'like', '%fries%');
                        }
                        if ($cat == 'pizza') {
                            $q->orWhere('name', 'like', '%pizza%')
                              ->orWhere('name', 'like', '%pepperoni%')
                              ->orWhere('description', 'like', '%pizza%')
                              ->orWhere('description', 'like', '%marinara%');
                        }
                        if ($cat == 'taco') {
                            $q->orWhere('name', 'like', '%taco%')
                              ->orWhere('name', 'like', '%quesadilla%')
                              ->orWhere('description', 'like', '%tortilla%')
                              ->orWhere('description', 'like', '%quesadilla%');
                        }
                        if ($cat == 'ayam') {
                            $q->orWhere('name', 'like', '%ayam%')
                              ->orWhere('name', 'like', '%chicken%')
                              ->orWhere('description', 'like', '%chicken%')
                              ->orWhere('description', 'like', '%ayam%');
                        }
                        if ($cat == 'minum') {
                            $q->orWhere('category', 'Drink')
                              ->orWhere('name', 'like', '%smoothie%')
                              ->orWhere('description', 'like', '%blend%')
                              ->orWhere('description', 'like', '%drink%');
                        }
                    }
                    $q->orWhere('name', 'like', '%' . $query . '%')
                      ->orWhere('description', 'like', '%' . $query . '%')
                      ->orWhere('category', 'like', '%' . $query . '%');
                })
                ->with('restaurant')
                ->take(5)
                ->get();
        } else {
            $matchingItems = MenuItem::where('is_available', true)
                ->where(function($q) use ($query) {
                    $q->where('name', 'like', '%' . $query . '%')
                      ->orWhere('description', 'like', '%' . $query . '%')
                      ->orWhere('category', 'like', '%' . $query . '%');
                })
                ->with('restaurant')
                ->take(5)
                ->get();
        }

        if ($matchingItems->isEmpty()) {
            $matchingItems = MenuItem::where('is_available', true)->with('restaurant')->take(3)->get();
            $replyMessage = "Halo! Maaf, saya tidak menemukan menu yang secara spesifik cocok dengan \"" . $message . "\". Namun, berikut beberapa menu favorit dari mitra restoran kami yang bisa Anda coba:";
        } else {
            if (in_array('sehat', $matchedCategories)) {
                $replyMessage = "Tentu! Berikut adalah menu makanan sehat dan rendah kalori pilihan kami yang sangat cocok untuk mendukung program diet Anda:";
            } else {
                $replyMessage = "Tentu! Berdasarkan pencarian Anda untuk \"" . $message . "\", berikut adalah menu yang kami rekomendasikan:";
            }
        }

        return response()->json([
            'status' => 'success',
            'message' => $replyMessage,
            'menu_items' => $matchingItems
        ]);
    }

    /**
     * Build system prompt for Gemini API content generation.
     */
    private function buildGeminiPrompt($userMessage, $menuItems)
    {
        $menuList = [];
        foreach ($menuItems as $item) {
            $menuList[] = [
                'id' => $item->id,
                'name' => $item->name,
                'category' => $item->category,
                'description' => $item->description,
                'price' => $item->price,
                'restaurant_name' => $item->restaurant ? $item->restaurant->name : 'N/A',
            ];
        }
        $jsonMenuItems = json_encode($menuList, JSON_PRETTY_PRINT);

        return <<<PROMPT
You are a friendly Indonesian food AI assistant for the food ordering platform 'SmartFood AI'.
The user says: "{$userMessage}"

Here is the JSON list of available menu items in our database:
{$jsonMenuItems}

Analyze the user request:
1. Identify if the user is looking for any specific type of food, taste, preference, category, or restaurant.
2. Select the matching menu items (max 5 items) that best fit the user's request.
3. Provide a friendly, natural, and helpful response in Indonesian recommending these dishes.

You MUST return your output strictly in JSON format with the following keys:
- "message": A brief, friendly, natural response in Indonesian recommending the food items. It can contain suggestions, explanations of why you selected them, and a warm tone.
- "menu_item_ids": An array of integers matching the recommended menu item IDs.

Ensure your response is valid JSON. Do not include markdown code block formatting (like ```json or ```) in the raw output. Output only the JSON.
PROMPT;
    }
}
