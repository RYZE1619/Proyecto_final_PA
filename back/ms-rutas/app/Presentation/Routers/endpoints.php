<?php

use App\Presentation\Repositories\RutaRepository;
use Slim\App;

return function (App $app) {
    $app->get('/rutas', [RutaRepository::class, 'consultar']);
    $app->get('/rutas/{id}', [RutaRepository::class, 'obtener']);
    $app->post('/rutas', [RutaRepository::class, 'crear']);
    $app->put('/rutas/{id}', [RutaRepository::class, 'editar']);
};
