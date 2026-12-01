<?php

use App\Presentation\Repositories\ViajeRepository;
use Slim\App;

return function (App $app) {
    $app->get('/seguimientos', [ViajeRepository::class, 'consultar']);
    $app->get('/viajes/{programacion_id}/seguimiento', [ViajeRepository::class, 'seguimientoPorViaje']);
    $app->post('/viajes/{programacion_id}/iniciar', [ViajeRepository::class, 'iniciar']);
    $app->patch('/viajes/{programacion_id}/estado', [ViajeRepository::class, 'actualizarEstado']);
    $app->post('/viajes/{programacion_id}/novedades', [ViajeRepository::class, 'registrarNovedad']);
    $app->post('/viajes/{programacion_id}/finalizar', [ViajeRepository::class, 'finalizar']);
};
