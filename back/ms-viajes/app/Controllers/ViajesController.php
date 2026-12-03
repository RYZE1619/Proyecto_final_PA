<?php

namespace App\Controllers;

use App\Models\SeguimientoViaje;
use Exception;
use Illuminate\Database\Capsule\Manager as Capsule;
use Illuminate\Database\Eloquent\Collection;

class ViajesController
{
    private const ESTADOS_VALIDOS = [
        'programado',
        'en_transito',
        'retrasado',
        'finalizado',
        'cancelado'
    ];

    public function consultarSeguimientos(array $filtros = []): Collection
    {
        $query = SeguimientoViaje::query();

        if (!empty($filtros['programacion_viaje_id'])) {
            $query->where('programacion_viaje_id', (int) $filtros['programacion_viaje_id']);
        }

        if (!empty($filtros['estado'])) {
            $query->where('estado', $filtros['estado']);
        }

        return $query->orderBy('fecha', 'desc')->orderBy('hora', 'desc')->get();
    }

    public function consultarSeguimientoPorViaje(int $programacionId): array
    {
        $programacion = $this->obtenerProgramacion($programacionId);

        $historial = SeguimientoViaje::where('programacion_viaje_id', $programacionId)
            ->orderBy('fecha', 'asc')
            ->orderBy('hora', 'asc')
            ->get();

        return [
            'programacion' => $programacion,
            'estado_actual' => $programacion->estado,
            'historial' => $historial
        ];
    }

    public function iniciarViaje(int $programacionId, array $data = []): SeguimientoViaje
    {
        $programacion = $this->obtenerProgramacion($programacionId);

        if ($programacion->estado === 'cancelado') {
            throw new Exception('No se puede iniciar un viaje cancelado', 400);
        }

        if ($programacion->estado === 'finalizado') {
            throw new Exception('No se puede iniciar un viaje que ya fue finalizado', 400);
        }

        if (in_array($programacion->estado, ['en_transito', 'retrasado'], true)) {
            throw new Exception('El viaje ya se encuentra iniciado', 400);
        }

        $this->actualizarEstadoProgramacion($programacionId, 'en_transito');

        $novedad = !empty($data['novedad']) ? trim((string) $data['novedad']) : 'Inicio de viaje';
        return $this->crearRegistro($programacionId, 'en_transito', $novedad, $data);
    }

    public function actualizarEstado(int $programacionId, array $data): SeguimientoViaje
    {
        $programacion = $this->obtenerProgramacion($programacionId);

        $estado = (string) ($data['estado'] ?? '');
        $this->validarTransicionEstado($programacion->estado, $estado);

        $this->actualizarEstadoProgramacion($programacionId, $estado);

        $novedad = isset($data['novedad']) ? trim((string) $data['novedad']) : "Cambio de estado a $estado";
        return $this->crearRegistro($programacionId, $estado, $novedad, $data);
    }

    public function registrarNovedad(int $programacionId, array $data): SeguimientoViaje
    {
        $programacion = $this->obtenerProgramacion($programacionId);

        if (empty($data['novedad']) || trim((string) $data['novedad']) === '') {
            throw new Exception('La descripción de la novedad es obligatoria', 400);
        }

        $estado = $data['estado'] ?? $programacion->estado;
        if ($estado !== $programacion->estado) {
            $this->validarTransicionEstado($programacion->estado, $estado);
            $this->actualizarEstadoProgramacion($programacionId, $estado);
        }

        return $this->crearRegistro($programacionId, $estado, trim((string) $data['novedad']), $data);
    }

    private function validarTransicionEstado(string $estadoActual, string $nuevoEstado): void
    {
        if (!in_array($nuevoEstado, self::ESTADOS_VALIDOS, true)) {
            throw new Exception('Estado de viaje no válido', 400);
        }

        if ($estadoActual === 'cancelado' && $nuevoEstado === 'en_transito') {
            throw new Exception('No se puede iniciar un viaje cancelado', 400);
        }

        if ($nuevoEstado === 'finalizado' && !in_array($estadoActual, ['en_transito', 'retrasado'], true)) {
            throw new Exception('No se puede finalizar un viaje que no ha sido iniciado', 400);
        }
    }

    public function finalizarViaje(int $programacionId, array $data = []): SeguimientoViaje
    {
        $programacion = $this->obtenerProgramacion($programacionId);

        if (!in_array($programacion->estado, ['en_transito', 'retrasado'], true)) {
            throw new Exception('No se puede finalizar un viaje que no ha sido iniciado', 400);
        }

        $this->actualizarEstadoProgramacion($programacionId, 'finalizado');

        $novedad = !empty($data['novedad']) ? trim((string) $data['novedad']) : 'Viaje finalizado';
        return $this->crearRegistro($programacionId, 'finalizado', $novedad, $data);
    }

    private function obtenerProgramacion(int $programacionId): object
    {
        $programacion = Capsule::connection('rutas')
            ->table('programaciones_viajes')
            ->where('id', $programacionId)
            ->first();

        if (!$programacion) {
            throw new Exception('La programación de viaje no existe', 404);
        }

        return $programacion;
    }

    private function actualizarEstadoProgramacion(int $programacionId, string $estado): void
    {
        Capsule::connection('rutas')
            ->table('programaciones_viajes')
            ->where('id', $programacionId)
            ->update([
                'estado' => $estado,
                'updated_at' => date('Y-m-d H:i:s')
            ]);
    }

    private function crearRegistro(int $programacionId, string $estado, ?string $novedad, array $data): SeguimientoViaje
    {
        $seguimiento = new SeguimientoViaje();
        $seguimiento->programacion_viaje_id = $programacionId;
        $seguimiento->fecha = !empty($data['fecha']) ? $data['fecha'] : date('Y-m-d');
        $seguimiento->hora = !empty($data['hora']) ? $data['hora'] : date('H:i:s');
        $seguimiento->estado = $estado;
        $seguimiento->novedad = $novedad;
        $seguimiento->save();

        return $seguimiento;
    }
}
