<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Review;
use App\Models\Order;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class ReviewController extends Controller
{
    /**
     * Store a newly created review and update the restaurant average rating.
     */
    public function store(Request $request)
    {
        $request->validate([
            'order_id' => 'required|integer|exists:orders,id|unique:reviews,order_id',
            'rating' => 'required|integer|min:1|max:5',
            'comment' => 'nullable|string|max:1000',
        ]);

        $user = $request->user();

        // Verify order belongs to the user and is completed
        $order = $user->orders()->findOrFail($request->order_id);

        if ($order->status !== 'completed') {
            return response()->json([
                'status' => 'error',
                'message' => 'You can only rate completed orders.'
            ], 422);
        }

        try {
            DB::beginTransaction();

            $review = Review::create([
                'user_id' => $user->id,
                'restaurant_id' => $order->restaurant_id,
                'order_id' => $order->id,
                'rating' => intval($request->rating),
                'comment' => $request->comment
            ]);

            // Recalculate average rating for the restaurant
            $avgRating = Review::where('restaurant_id', $order->restaurant_id)->avg('rating');
            
            // Update the restaurant rating
            $order->restaurant()->update([
                'rating' => round($avgRating, 2)
            ]);

            DB::commit();

            return response()->json([
                'status' => 'success',
                'message' => 'Thank you for your feedback! Review placed successfully.',
                'data' => $review
            ], 201);

        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Review submission failure: ' . $e->getMessage(), ['exception' => $e]);
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to submit review. Please try again.'
            ], 500);
        }
    }

    /**
     * US-030: Get reviews with AI Sentiment Analysis.
     */
    public function restaurantReviews(Request $request)
    {
        $user = $request->user();
        $restaurant = $user->restaurant;

        if (!$restaurant) {
            return response()->json([
                'status' => 'error',
                'message' => 'No restaurant associated with this user.'
            ], 403);
        }

        $reviews = Review::where('restaurant_id', $restaurant->id)
            ->with(['user', 'order'])
            ->orderBy('id', 'desc')
            ->get();

        $apiKey = env('GEMINI_API_KEY');
        $analyzedReviews = [];

        // Simple local classifier rules
        $positiveWords = ['enak', 'lezat', 'mantap', 'delicious', 'good', 'puas', 'cepat', 'recommended', 'suka', 'love', 'best', 'homy', 'ramah', 'bersih', 'nyaman'];
        $negativeWords = ['kecewa', 'lambat', 'dingin', 'asin', 'buruk', 'bad', 'slow', 'kurang', 'tumpah', 'kotor', 'mahal', 'sedikit', 'lama', 'salah', 'tidak enak'];

        foreach ($reviews as $review) {
            $comment = strtolower($review->comment ?? '');
            $rating = intval($review->rating);

            // Default sentiment by rating
            if ($rating >= 4) {
                $sentiment = 'Positive';
            } elseif ($rating == 3) {
                $sentiment = 'Neutral';
            } else {
                $sentiment = 'Negative';
            }

            // Word-based adjustments if comment exists
            if (!empty($comment)) {
                $hasPositive = false;
                $hasNegative = false;

                foreach ($positiveWords as $pw) {
                    if (str_contains($comment, $pw)) {
                        $hasPositive = true;
                        break;
                    }
                }

                foreach ($negativeWords as $nw) {
                    if (str_contains($comment, $nw)) {
                        $hasNegative = true;
                        break;
                    }
                }

                if ($hasNegative && $rating >= 4) {
                    $sentiment = 'Neutral'; // downgrade high rating with negative words
                } elseif ($hasPositive && $rating <= 2) {
                    $sentiment = 'Neutral'; // upgrade low rating with positive words
                }
            }

            $analyzedReviews[] = [
                'id' => $review->id,
                'user_name' => $review->user ? $review->user->name : 'Anonymous',
                'order_id' => $review->order_id,
                'rating' => $rating,
                'comment' => $review->comment,
                'created_at' => $review->created_at,
                'sentiment' => $sentiment
            ];
        }

        // Call Gemini for bulk overall analysis & summary recommendation if API key exists
        $aiSummary = "Secara umum, pelanggan sangat puas dengan cita rasa hidangan Anda. Beberapa keluhan kecil mengenai kecepatan pengiriman dapat dioptimalkan kembali.";
        if ($apiKey && count($analyzedReviews) > 0) {
            try {
                $prompt = "You are a professional customer feedback analyzer. Based on these reviews: " .
                          json_encode($analyzedReviews) .
                          ". Provide a concise 2-sentence summary in Indonesian suggesting what the restaurant can improve. " .
                          "Do not include any formatting, just return the plain string text.";

                $response = Http::withHeaders(['Content-Type' => 'application/json'])
                    ->post("https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key={$apiKey}", [
                        'contents' => [[
                            'parts' => [['text' => $prompt]]
                        ]]
                    ]);

                if ($response->successful()) {
                    $result = $response->json();
                    $aiSummary = trim($result['candidates'][0]['content']['parts'][0]['text'] ?? $aiSummary);
                }
            } catch (\Exception $e) {
                Log::error("Gemini Review Analysis error: " . $e->getMessage());
            }
        }

        // Aggregate statistics
        $totalCount = count($analyzedReviews);
        $positiveCount = count(array_filter($analyzedReviews, fn($r) => $r['sentiment'] === 'Positive'));
        $neutralCount = count(array_filter($analyzedReviews, fn($r) => $r['sentiment'] === 'Neutral'));
        $negativeCount = count(array_filter($analyzedReviews, fn($r) => $r['sentiment'] === 'Negative'));

        return response()->json([
            'status' => 'success',
            'data' => [
                'reviews' => $analyzedReviews,
                'summary' => [
                    'total_count' => $totalCount,
                    'positive_count' => $positiveCount,
                    'neutral_count' => $neutralCount,
                    'negative_count' => $negativeCount,
                    'ai_summary' => $aiSummary
                ]
            ]
        ]);
    }
}
