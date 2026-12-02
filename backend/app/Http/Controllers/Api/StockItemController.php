<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Api\Concerns\CrudsSimpleResource;
use App\Http\Controllers\Controller;
use App\Models\StockItem;
use Illuminate\Http\Request;

class StockItemController extends Controller
{
    use CrudsSimpleResource;

    protected function modelClass(): string
    {
        return StockItem::class;
    }

    protected function with(): array
    {
        return ['warehouse'];
    }

    protected function searchable(): array
    {
        return ['name', 'sku'];
    }

    protected function rules(bool $isUpdate): array
    {
        $required = $isUpdate ? 'sometimes' : 'required';

        return [
            'sku' => [$required, 'string'],
            'name' => [$required, 'string'],
            'category' => ['nullable', 'string'],
            'warehouse_id' => [$required, 'exists:warehouses,id'],
            'bin_location' => ['nullable', 'string'],
            'quantity' => ['nullable', 'integer', 'min:0'],
            'reorder_level' => ['nullable', 'integer', 'min:0'],
            'unit' => ['nullable', 'string'],
            'batch_number' => ['nullable', 'string'],
        ];
    }

    public function store(Request $request)
    {
        $data = $request->validate($this->rules(false));
        $data['status'] = $this->deriveStatus($data['quantity'] ?? 0, $data['reorder_level'] ?? 0);
        $item = StockItem::create($data);

        return response()->json($item->fresh($this->with()), 201);
    }

    public function update(Request $request, string $id)
    {
        $item = StockItem::findOrFail($id);
        $data = $request->validate($this->rules(true));
        $data['status'] = $this->deriveStatus($data['quantity'] ?? $item->quantity, $data['reorder_level'] ?? $item->reorder_level);
        $item->update($data);

        return $item->fresh($this->with());
    }

    // Status always follows quantity vs. reorder level rather than being set by
    // hand, so it can't drift out of sync with the number actually on the shelf.
    private function deriveStatus(int $quantity, int $reorderLevel): string
    {
        if ($quantity <= 0) {
            return 'out_of_stock';
        }

        return $quantity <= $reorderLevel ? 'low_stock' : 'in_stock';
    }
}
