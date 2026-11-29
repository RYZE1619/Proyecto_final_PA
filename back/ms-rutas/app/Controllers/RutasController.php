<?php

namespace App\Controllers;

use App\Models\Ruta;
use Exception;
use Illuminate\Database\Eloquent\Collection;

class RutasController
{
    public function consultar(array $filtros = []): Collection
    {
        $query = Ruta::query();

        if (!empty($filtros['ciudad'])) {
            $ciudad = trim($filtros['ciudad']);
            $query->where(function ($q) use ($ciudad) {
                $q->where('ciudad_origen', 'like', "%$ciudad%")
                  ->orWhere('ciudad_destino', 'like', "%$ciudad%");
            });
        }

        if (!empty($filtros['ciudad_origen'])) {
            $query->where('ciudad_origen', 'like', '%' . trim($filtros['ciudad_origen']) . '%');
        }

        if (!empty($filtros['ciudad_destino'])) {
            $query->where('ciudad_destino', 'like', '%' . trim($filtros['ciudad_destino']) . '%');
        }

        return $query->get();
    }

    public function obtenerPorId(int $id): Ruta
    {
        return Ruta::findOrFail($id);
    }

    public function crear(array $data): Ruta
    {
        $this->validarCamposObligatorios($data);

        $origen = trim($data['ciudad_origen']);
        $destino = trim($data['ciudad_destino']);

        if (Ruta::where('ciudad_origen', $origen)->where('ciudad_destino', $destino)->exists()) {
            throw new Exception('Ya existe una ruta registrada con ese origen y destino', 400);
        }

        $distancia = (float) $data['distancia'];
        if ($distancia <= 0) {
            throw new Exception('La distancia debe ser mayor a cero', 400);
        }

        $ruta = new Ruta();
        $ruta->ciudad_origen = $origen;
        $ruta->ciudad_destino = $destino;
        $ruta->distancia = $distancia;
        $ruta->tiempo_estimado = trim((string) $data['tiempo_estimado']);
        $ruta->observaciones = isset($data['observaciones']) ? trim((string) $data['observaciones']) : null;
        $ruta->save();

        return $ruta;
    }

    public function editar(int $id, array $data): Ruta
    {
        $ruta = Ruta::findOrFail($id);

        $nuevoOrigen = isset($data['ciudad_origen']) ? trim($data['ciudad_origen']) : $ruta->ciudad_origen;
        $nuevoDestino = isset($data['ciudad_destino']) ? trim($data['ciudad_destino']) : $ruta->ciudad_destino;

        if (isset($data['ciudad_origen']) || isset($data['ciudad_destino'])) {
            if (Ruta::where('ciudad_origen', $nuevoOrigen)
                ->where('ciudad_destino', $nuevoDestino)
                ->where('id', '!=', $id)
                ->exists()) {
                throw new Exception('Ya existe otra ruta con ese origen y destino', 400);
            }
            $ruta->ciudad_origen = $nuevoOrigen;
            $ruta->ciudad_destino = $nuevoDestino;
        }

        if (isset($data['distancia'])) {
            $distancia = (float) $data['distancia'];
            if ($distancia <= 0) {
                throw new Exception('La distancia debe ser mayor a cero', 400);
            }
            $ruta->distancia = $distancia;
        }

        if (isset($data['tiempo_estimado'])) {
            $ruta->tiempo_estimado = trim((string) $data['tiempo_estimado']);
        }

        if (array_key_exists('observaciones', $data)) {
            $ruta->observaciones = $data['observaciones'] !== null ? trim((string) $data['observaciones']) : null;
        }

        $ruta->save();
        return $ruta;
    }

    private function validarCamposObligatorios(array $data): void
    {
        $requeridos = [
            'ciudad_origen',
            'ciudad_destino',
            'distancia',
            'tiempo_estimado'
        ];

        foreach ($requeridos as $campo) {
            if (!isset($data[$campo]) || trim((string) $data[$campo]) === '') {
                throw new Exception("El campo $campo es obligatorio", 400);
            }
        }
    }
}
