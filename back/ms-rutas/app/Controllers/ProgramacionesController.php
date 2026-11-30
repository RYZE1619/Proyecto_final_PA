<?php

namespace App\Controllers;

use App\Models\ProgramacionViaje;
use App\Models\Ruta;
use Exception;
use Illuminate\Database\Capsule\Manager as Capsule;
use Illuminate\Database\Eloquent\Collection;

class ProgramacionesController
{
    private const ESTADOS_VALIDOS = [
        'programado',
        'en_transito',
        'retrasado',
        'finalizado',
        'cancelado'
    ];

    public function consultar(array $filtros = []): Collection
    {
        $query = ProgramacionViaje::query();

        if (!empty($filtros['conductor_id'])) {
            $query->where('conductor_id', (int) $filtros['conductor_id']);
        }

        if (!empty($filtros['vehiculo_id'])) {
            $query->where('vehiculo_id', (int) $filtros['vehiculo_id']);
        }

        if (!empty($filtros['estado'])) {
            $query->where('estado', $filtros['estado']);
        }

        $fecha = $filtros['fecha_salida'] ?? $filtros['fecha'] ?? null;
        if (!empty($fecha)) {
            $query->where('fecha_salida', $fecha);
        }

        return $query->get();
    }

    public function obtenerPorId(int $id): ProgramacionViaje
    {
        return ProgramacionViaje::findOrFail($id);
    }

    public function programar(array $data): ProgramacionViaje
    {
        $this->validarCamposObligatorios($data);

        $conductorId = (int) $data['conductor_id'];
        $vehiculoId = (int) $data['vehiculo_id'];
        $rutaId = (int) $data['ruta_id'];
        $fechaSalida = $data['fecha_salida'];

        if (!Ruta::where('id', $rutaId)->exists()) {
            throw new Exception('La ruta seleccionada no existe', 400);
        }

        $this->validarConductor($conductorId, $fechaSalida);
        $this->validarVehiculo($vehiculoId, $fechaSalida);

        $programacion = new ProgramacionViaje();
        $programacion->conductor_id = $conductorId;
        $programacion->vehiculo_id = $vehiculoId;
        $programacion->ruta_id = $rutaId;
        $programacion->fecha_salida = $fechaSalida;
        $programacion->hora_salida = $data['hora_salida'];
        $programacion->fecha_estimada_llegada = $data['fecha_estimada_llegada'];
        $programacion->observaciones = isset($data['observaciones']) ? trim((string) $data['observaciones']) : null;
        $programacion->estado = 'programado';
        $programacion->save();

        return $programacion;
    }

    public function reprogramar(int $id, array $data): ProgramacionViaje
    {
        $programacion = ProgramacionViaje::findOrFail($id);

        if (in_array($programacion->estado, ['finalizado', 'cancelado'], true)) {
            throw new Exception('No se puede reprogramar un viaje finalizado o cancelado', 400);
        }

        $fechaSalida = $data['fecha_salida'] ?? $programacion->fecha_salida;
        $conductorId = isset($data['conductor_id']) ? (int) $data['conductor_id'] : (int) $programacion->conductor_id;
        $vehiculoId = isset($data['vehiculo_id']) ? (int) $data['vehiculo_id'] : (int) $programacion->vehiculo_id;

        if (isset($data['conductor_id']) || isset($data['fecha_salida'])) {
            $this->validarConductor($conductorId, $fechaSalida, $id);
        }

        if (isset($data['vehiculo_id']) || isset($data['fecha_salida'])) {
            $this->validarVehiculo($vehiculoId, $fechaSalida, $id);
        }

        $programacion->conductor_id = $conductorId;
        $programacion->vehiculo_id = $vehiculoId;
        $programacion->fecha_salida = $fechaSalida;

        if (isset($data['hora_salida'])) {
            $programacion->hora_salida = $data['hora_salida'];
        }
        if (isset($data['fecha_estimada_llegada'])) {
            $programacion->fecha_estimada_llegada = $data['fecha_estimada_llegada'];
        }
        if (array_key_exists('observaciones', $data)) {
            $programacion->observaciones = $data['observaciones'] !== null ? trim((string) $data['observaciones']) : null;
        }
        if (isset($data['estado'])) {
            if (!in_array($data['estado'], self::ESTADOS_VALIDOS, true)) {
                throw new Exception('Estado de programación no válido', 400);
            }
            $programacion->estado = $data['estado'];
        }

        $programacion->save();
        return $programacion;
    }

    private function validarConductor(int $conductorId, string $fechaSalida, ?int $excluirId = null): void
    {
        $conductor = Capsule::connection('conductores')
            ->table('conductores')
            ->where('id', $conductorId)
            ->first();

        if (!$conductor) {
            throw new Exception('El conductor seleccionado no existe', 400);
        }

        if ($conductor->estado === 'inactivo') {
            throw new Exception('No se puede asignar un conductor inactivo', 400);
        }

        if ($conductor->estado !== 'disponible') {
            throw new Exception('El conductor no está disponible actualmente', 400);
        }

        $ocupado = ProgramacionViaje::where('conductor_id', $conductorId)
            ->where('fecha_salida', $fechaSalida)
            ->whereIn('estado', ['programado', 'en_transito', 'retrasado']);

        if ($excluirId !== null) {
            $ocupado->where('id', '!=', $excluirId);
        }

        if ($ocupado->exists()) {
            throw new Exception('El conductor ya tiene un viaje programado para esa fecha', 400);
        }
    }

    private function validarVehiculo(int $vehiculoId, string $fechaSalida, ?int $excluirId = null): void
    {
        $vehiculo = Capsule::connection('vehiculos')
            ->table('vehiculos')
            ->where('id', $vehiculoId)
            ->first();

        if (!$vehiculo) {
            throw new Exception('El vehículo seleccionado no existe', 400);
        }

        if ($vehiculo->estado === 'mantenimiento') {
            throw new Exception('No se puede asignar un vehículo en mantenimiento', 400);
        }

        if ($vehiculo->estado !== 'disponible') {
            throw new Exception('El vehículo no está disponible actualmente', 400);
        }

        $ocupado = ProgramacionViaje::where('vehiculo_id', $vehiculoId)
            ->where('fecha_salida', $fechaSalida)
            ->whereIn('estado', ['programado', 'en_transito', 'retrasado']);

        if ($excluirId !== null) {
            $ocupado->where('id', '!=', $excluirId);
        }

        if ($ocupado->exists()) {
            throw new Exception('El vehículo ya tiene un viaje programado para esa fecha', 400);
        }
    }

    private function validarCamposObligatorios(array $data): void
    {
        $requeridos = [
            'conductor_id',
            'vehiculo_id',
            'ruta_id',
            'fecha_salida',
            'hora_salida',
            'fecha_estimada_llegada'
        ];

        foreach ($requeridos as $campo) {
            if (!isset($data[$campo]) || trim((string) $data[$campo]) === '') {
                throw new Exception("El campo $campo es obligatorio", 400);
            }
        }
    }
}
