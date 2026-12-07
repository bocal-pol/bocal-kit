<?php

namespace App\Services;

use App\Models\Order;

final class PriceService
{
    public function price(Order $order): float
    {
        return TaxService::rate();
    }
}
