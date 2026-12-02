<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;

/**
 * A minimal, read-only staff list (id/name/role only -- no email/phone) for
 * "assign to" dropdowns across modules. Full user records (UserController)
 * stay restricted to super_admin; picking an assignee is a much lower-
 * sensitivity need every authenticated user legitimately has.
 */
class StaffDirectoryController extends Controller
{
    public function index(Request $request)
    {
        $query = User::query()->where('active', true)->select('id', 'name', 'role');

        if ($role = $request->string('role')->toString()) {
            $query->where('role', $role);
        }

        return $query->orderBy('name')->get();
    }
}
