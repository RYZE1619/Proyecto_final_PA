# LogiTrans Express — Sistema de Control de Rutas y Transporte de Carga

Arquitectura de microservicios para la gestión de conductores, vehículos, rutas, programación de viajes y seguimiento operativo.

## Herramientas

- **Frontend:** HTML5, CSS3, JavaScript Vanilla (`fetch`)
- **Backend:** PHP 8+, Slim Framework 4, Eloquent ORM, Composer
- **Base de datos:** MySQL

## Estructura del Proyecto

```Carpetas de proyecto sistemas de control de rutas
Proyecto_final_PA/
├── database/
│           ├── ms_auth.sql
│           ├── ms_conductores.sql
│           ├── ms_vehiculos.sql
│           ├── ms_rutas.sql
│           └── ms_viajes.sql
├── back/
│           ├── ms-auth
│           ├── ms-conductores
│           ├── ms-vehiculos
│           ├── ms-rutas
│           └── ms-viajes
└── front/
            ├── css
            ├── js
            ├── index.html
            ├── conductores.html
            ├── vehiculos.html
            ├── rutas.html
            ├── programacion.html
            └── viajes.html
```

## Ejecución Local

1. Importar cada archivo SQL de `database/` en MySQL.
2. Instalar dependencias de Composer en cada microservicio:
   ```bash
   composer install
   ```
3. Iniciar los microservicios desde la carpeta `public` de cada uno:
   - `ms-auth`: `php -S localhost:8001 -t public`
   - `ms-conductores`: `php -S localhost:8002 -t public`
   - `ms-vehiculos`: `php -S localhost:8003 -t public`
   - `ms-rutas`: `php -S localhost:8004 -t public`
   - `ms-viajes`: `php -S localhost:8005 -t public`
4. Abrir `front/index.html` mediante un servidor web local

## Documentación de Endpoints

> Todos los endpoints (excepto `/login`) requieren el header `Authorization: Bearer <token>` con una sesión activa en `ms-auth`.

### 1. `ms-auth` (`http://localhost:8001`)

| Método | Ruta | Descripción | Body / Headers |
| :--- | :--- | :--- | :--- |
| `POST` | `/login` | Inicio de sesión con usuario o correo | `{ "usuario": "admin", "contrasena": "admin123" }` |
| `POST` | `/logout` | Cierre de sesión e invalidación de token | Header `Authorization: Bearer <token>` |
| `GET` | `/validar-sesion` | Verifica si el token y la sesión están activos | Header `Authorization: Bearer <token>` |

### 2. `ms-conductores` (`http://localhost:8002`)

| Método | Ruta | Descripción | Parámetros / Body |
| :--- | :--- | :--- | :--- |
| `GET` | `/conductores` | Listar o buscar conductores | Query opcional: `?documento=`, `?numero_licencia=`, `?estado=` |
| `GET` | `/conductores/{id}` | Obtener conductor por ID | Parámetro `id` |
| `POST` | `/conductores` | Registrar conductor (valida duplicados y vigencia de licencia) | `{ "nombres", "apellidos", "documento", "telefono", "correo", "numero_licencia", "categoria_licencia", "fecha_vencimiento_licencia", "estado" }` |
| `PUT` | `/conductores/{id}` | Editar información personal, licencia o estado | Mismos campos editables |
| `PATCH` | `/conductores/{id}/estado` | Cambiar estado (`disponible`, `en_ruta`, `inactivo`) | `{ "estado": "en_ruta" }` |

### 3. `ms-vehiculos` (`http://localhost:8003`)

| Método | Ruta | Descripción | Parámetros / Body |
| :--- | :--- | :--- | :--- |
| `GET` | `/vehiculos` | Listar o buscar vehículos | Query opcional: `?placa=`, `?estado=`, `?tipo_vehiculo=` |
| `GET` | `/vehiculos/{id}` | Obtener vehículo por ID | Parámetro `id` |
| `POST` | `/vehiculos` | Registrar vehículo (valida placa única y capacidad > 0) | `{ "placa", "tipo_vehiculo", "capacidad_carga", "modelo", "marca", "estado" }` |
| `PUT` | `/vehiculos/{id}` | Editar capacidad, estado o información general | Mismos campos editables |

### 4. `ms-rutas` (`http://localhost:8004`)

#### Rutas
| Método | Ruta | Descripción | Parámetros / Body |
| :--- | :--- | :--- | :--- |
| `GET` | `/rutas` | Listar o buscar rutas por ciudad | Query opcional: `?ciudad=`, `?ciudad_origen=`, `?ciudad_destino=` |
| `GET` | `/rutas/{id}` | Obtener detalle y tiempo estimado de una ruta | Parámetro `id` |
| `POST` | `/rutas` | Crear ruta (valida ruta única y distancia > 0) | `{ "ciudad_origen", "ciudad_destino", "distancia", "tiempo_estimado", "observaciones" }` |
| `PUT` | `/rutas/{id}` | Editar distancia, tiempo estimado u observaciones | `{ "distancia", "tiempo_estimado", "observaciones" }` |

#### Programación de Viajes
| Método | Ruta | Descripción | Parámetros / Body |
| :--- | :--- | :--- | :--- |
| `GET` | `/programaciones` | Listar o buscar programaciones | Query opcional: `?conductor_id=`, `?vehiculo_id=`, `?estado=`, `?fecha_salida=` |
| `GET` | `/programaciones/{id}` | Obtener programación por ID | Parámetro `id` |
| `POST` | `/programaciones` | Programar viaje (valida conductor/vehículo disponible y sin cruces) | `{ "conductor_id", "vehiculo_id", "ruta_id", "fecha_salida", "hora_salida", "fecha_estimada_llegada", "observaciones" }` |
| `PUT` | `/programaciones/{id}` | Reprogramar fechas, conductor, vehículo u observaciones | Campos editables |

### 5. `ms-viajes` (`http://localhost:8005`)

| Método | Ruta | Descripción | Parámetros / Body |
| :--- | :--- | :--- | :--- |
| `GET` | `/seguimientos` | Listar seguimientos | Query opcional: `?programacion_viaje_id=`, `?estado=` |
| `GET` | `/viajes/{programacion_id}/seguimiento` | Consultar estado actual, historial y novedades de un viaje | Parámetro `programacion_id` |
| `POST` | `/viajes/{programacion_id}/iniciar` | Iniciar viaje programado (no permite cancelados) | `{ "novedad" }` (opcional) |
| `PATCH` | `/viajes/{programacion_id}/estado` | Actualizar estado del viaje (`programado`, `en_transito`, `retrasado`, `finalizado`, `cancelado`) | `{ "estado", "novedad", "fecha", "hora" }` |
| `POST` | `/viajes/{programacion_id}/novedades` | Registrar retrasos, incidentes u observaciones | `{ "novedad", "estado", "fecha", "hora" }` |
| `POST` | `/viajes/{programacion_id}/finalizar` | Finalizar viaje iniciado | `{ "novedad" }` (opcional) |
