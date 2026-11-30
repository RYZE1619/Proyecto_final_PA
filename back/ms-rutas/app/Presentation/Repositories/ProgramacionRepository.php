<?php

namespace App\Presentation\Repositories;

use App\Controllers\ProgramacionesController;
use Exception;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;

class ProgramacionRepository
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
        $controller = new ProgramacionesController();
        $rows = $controller->consultar($filtros);

        return $this->jsonResponse($response, [
            'ok' => true,
            'data' => $rows
        ], 200);
    }

    public function obtener(Request $request, Response $response, $args): Response
    {
        try {
            $controller = new ProgramacionesController();
            $row = $controller->obtenerPorId((int) $args['id']);

            return $this->jsonResponse($response, [
                'ok' => true,
                'data' => $row
            ], 200);
        } catch (ModelNotFoundException $ex) {
            return $this->jsonResponse($response, [
                'ok' => false,
                'mensaje' => 'Programación de viaje no encontrada'
            ], 404);
        }
    }

    public function programar(Request $request, Response $response, $args): Response
    {
        try {
            $data = json_decode($request->getBody()->getContents(), true) ?? [];
            $controller = new ProgramacionesController();
            $row = $controller->programar($data);

            return $this->jsonResponse($response, [
                'ok' => true,
                'mensaje' => 'Viaje programado correctamente',
                'data' => $row
            ], 201);
        } catch (Exception $ex) {
            return $this->jsonResponse($response, [
                'ok' => false,
                'mensaje' => $ex->getMessage()
            ], 400);
        }
    }

    public function reprogramar(Request $request, Response $response, $args): Response
    {
        try {
            $data = json_decode($request->getBody()->getContents(), true) ?? [];
            $controller = new ProgramacionesController();
            $row = $controller->reprogramar((int) $args['id'], $data);

            return $this->jsonResponse($response, [
                'ok' => true,
                'mensaje' => 'Viaje reprogramado correctamente',
                'data' => $row
            ], 200);
        } catch (ModelNotFoundException $ex) {
            return $this->jsonResponse($response, [
                'ok' => false,
                'mensaje' => 'Programación de viaje no encontrada'
            ], 404);
        } catch (Exception $ex) {
            return $this->jsonResponse($response, [
                'ok' => false,
                'mensaje' => $ex->getMessage()
            ], 400);
        }
    }
}
