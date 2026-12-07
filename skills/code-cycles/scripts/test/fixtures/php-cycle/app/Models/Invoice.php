<?php

namespace App\Models;

class Invoice
{
    public function back() { return \App\Http\Controllers\OrderController::class; }
}
