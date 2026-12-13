<?php

namespace Tests\Unit;

use App\Support\GeoDistance;
use PHPUnit\Framework\TestCase;

class GeoDistanceTest extends TestCase
{
    public function test_returns_zero_for_the_same_coordinates(): void
    {
        $this->assertSame(0.0, GeoDistance::kilometers(-6.2, 106.8, -6.2, 106.8));
    }

    public function test_calculates_distance_between_coordinates_in_kilometers(): void
    {
        $this->assertEqualsWithDelta(111.2, GeoDistance::kilometers(0, 0, 0, 1), 0.2);
    }
}
