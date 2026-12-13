<?php

namespace App\Support;

final class GeoDistance
{
    public static function kilometers(float $latitude1, float $longitude1, float $latitude2, float $longitude2): float
    {
        $latitudeDifference = deg2rad($latitude2 - $latitude1);
        $longitudeDifference = deg2rad($longitude2 - $longitude1);

        $haversine = sin($latitudeDifference / 2) ** 2
            + cos(deg2rad($latitude1)) * cos(deg2rad($latitude2))
            * sin($longitudeDifference / 2) ** 2;
        $haversine = max(0, min(1, $haversine));

        return 6371 * 2 * atan2(sqrt($haversine), sqrt(1 - $haversine));
    }
}
