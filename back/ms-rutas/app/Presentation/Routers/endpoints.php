<?php

use App\Presentation\Repositories\ProgramacionRepository;
use App\Presentation\Repositories\RutaRepository;
use Slim\App;

return function (App $app) {
    $app->get('/rutas', [RutaRepository::class, 'consultar']);
    $app->get('/rutas/{id}', [RutaRepository::class, 'obtener']);
    $app->post('/rutas', [RutaRepository::class, 'crear']);
    $app->put('/rutas/{id}', [RutaRepository::class, 'editar']);

    $app->get('/programaciones', [ProgramacionRepository::class, 'consultar']);
    $app->get('/programaciones/{id}', [ProgramacionRepository::class, 'obtener']);
    $app->post('/programaciones', [ProgramacionRepository::class, 'programar']);
    $app->put('/programaciones/{id}', [ProgramacionRepository::class, 'reprogramar']);
};
