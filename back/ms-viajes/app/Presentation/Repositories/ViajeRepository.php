<?php

namespace App\Presentation\Repositories;

use App\Controllers\ViajesController;
use Exception;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;

class ViajeRepository
{
    private function jsonResponse(Response $response, mixed $data, int $status = 200): Response
    {
        $response->getBody()->write(json_encode($data));
        return $response
            ->withStatus($status)
            ->withHeader('Content-Type', 'application/json');
    }

    public function consultar(Request $request, Response $response, $args): Response
    {
        $filtros = $request->getQueryParams();
        $controller = new ViajesController();
        $rows = $controller->consultarSeguimientos($filtros);

        return $this->jsonResponse($response, [
            'ok' => true,
            'data' => $rows
        ], 200);
    }

    public function seguimientoPorViaje(Request $request, Response $response, $args): Response
    {
        try {
            $controller = new ViajesController();
            $data = $controller->consultarSeguimientoPorViaje((int) $args['programacion_id']);

            return $this->jsonResponse($response, [
                'ok' => true,
                'data' => $data
            ], 200);
        } catch (Exception $ex) {
            $status = $ex->getCode() === 404 ? 404 : 400;
            return $this->jsonResponse($response, [
                'ok' => false,
                'mensaje' => $ex->getMessage()
            ], $status);
        }
    }

    public function iniciar(Request $request, Response $response, $args): Response
    {
        try {
            $data = json_decode($request->getBody()->getContents(), true) ?? [];
            $controller = new ViajesController();
            $row = $controller->iniciarViaje((int) $args['programacion_id'], $data);

            return $this->jsonResponse($response, [
                'ok' => true,
                'mensaje' => 'Viaje iniciado correctamente',
                'data' => $row
            ], 201);
        } catch (Exception $ex) {
            $status = $ex->getCode() === 404 ? 404 : 400;
            return $this->jsonResponse($response, [
                'ok' => false,
                'mensaje' => $ex->getMessage()
            ], $status);
        }
    }

    public function actualizarEstado(Request $request, Response $response, $args): Response
    {
        try {
            $data = json_decode($request->getBody()->getContents(), true) ?? [];
            $controller = new ViajesController();
            $row = $controller->actualizarEstado((int) $args['programacion_id'], $data);

            return $this->jsonResponse($response, [
                'ok' => true,
                'mensaje' => 'Estado del viaje actualizado',
                'data' => $row
            ], 200);
        } catch (Exception $ex) {
            $status = $ex->getCode() === 404 ? 404 : 400;
            return $this->jsonResponse($response, [
                'ok' => false,
                'mensaje' => $ex->getMessage()
            ], $status);
        }
    }

    public function registrarNovedad(Request $request, Response $response, $args): Response
    {
        try {
            $data = json_decode($request->getBody()->getContents(), true) ?? [];
            $controller = new ViajesController();
            $row = $controller->registrarNovedad((int) $args['programacion_id'], $data);

            return $this->jsonResponse($response, [
                'ok' => true,
                'mensaje' => 'Novedad registrada correctamente',
                'data' => $row
            ], 201);
        } catch (Exception $ex) {
            $status = $ex->getCode() === 404 ? 404 : 400;
            return $this->jsonResponse($response, [
                'ok' => false,
                'mensaje' => $ex->getMessage()
            ], $status);
        }
    }

    public function finalizar(Request $request, Response $response, $args): Response
    {
        try {
            $data = json_decode($request->getBody()->getContents(), true) ?? [];
            $controller = new ViajesController();
            $row = $controller->finalizarViaje((int) $args['programacion_id'], $data);

            return $this->jsonResponse($response, [
                'ok' => true,
                'mensaje' => 'Viaje finalizado correctamente',
                'data' => $row
            ], 200);
        } catch (Exception $ex) {
            $status = $ex->getCode() === 404 ? 404 : 400;
            return $this->jsonResponse($response, [
                'ok' => false,
                'mensaje' => $ex->getMessage()
            ], $status);
        }
    }
}
