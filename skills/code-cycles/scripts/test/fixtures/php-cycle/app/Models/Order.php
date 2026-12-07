<?php

namespace App\Models;

use App\Services\{PriceService, TaxService as Tax};
// use App\Services\FakeService; — a comment must not create an edge

class Order
{
    public function total(): float
    {
        $label = "App\Http\Controllers\OrderController"; // a string must not create an edge
        return (new PriceService())->price($this) + Tax::rate();
    }
}
