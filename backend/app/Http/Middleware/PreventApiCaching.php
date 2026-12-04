<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Shared hosting (e.g. Hostinger/LiteSpeed) commonly caches any GET response
 * at the web-server level by URL alone, ignoring the Authorization header.
 * Without this, every user's "/v1/quotations" (and similarly-shaped list
 * endpoints) can get stuck serving the first cached response indefinitely,
 * even across a hard refresh, no matter how many records are actually
 * created. These headers are the standard way to opt an endpoint out of
 * any such cache sitting between the browser and PHP.
 */
class PreventApiCaching
{
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        $response->headers->set('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
        $response->headers->set('Pragma', 'no-cache');
        $response->headers->set('X-LiteSpeed-Cache-Control', 'no-cache');

        return $response;
    }
}
