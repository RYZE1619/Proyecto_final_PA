document.addEventListener('DOMContentLoaded', async () => {
    const usuario = await verificarAutenticacion();
    if (!usuario) return;

    inicializarNavegacion();

    const tablaViajes = document.getElementById('tabla-viajes');
    const panelNovedad = document.getElementById('panel-novedad');
    const formNovedad = document.getElementById('form-novedad');
    const btnCerrarNovedad = document.getElementById('btn-cerrar-novedad');
    const panelSeguimiento = document.getElementById('panel-seguimiento');
    const tablaSeguimiento = document.getElementById('tabla-seguimiento');

    const mapaConductores = {};
    const mapaVehiculos = {};
    const mapaRutas = {};

    function claseInsignia(estado) {
        if (estado === 'finalizado') return 'insignia--ok';
        if (estado === 'cancelado') return 'insignia--no';
        if (estado === 'retrasado') return 'insignia--advertencia';
        if (estado === 'en_transito') return 'insignia--info';
        return 'insignia--pendiente';
    }

    async function cargarCatalogos() {
        try {
            const [resCond, resVeh, resRut] = await Promise.all([
                apiFetch(API_URLS.conductores, '/conductores', { method: 'GET' }),
                apiFetch(API_URLS.vehiculos, '/vehiculos', { method: 'GET' }),
                apiFetch(API_URLS.rutas, '/rutas', { method: 'GET' })
            ]);

            (resCond.data || []).forEach((c) => {
                mapaConductores[c.id] = `${c.nombres} ${c.apellidos}`;
            });
            (resVeh.data || []).forEach((v) => {
                mapaVehiculos[v.id] = `${v.placa} (${v.tipo_vehiculo})`;
            });
            (resRut.data || []).forEach((r) => {
                mapaRutas[r.id] = `${r.ciudad_origen} -> ${r.ciudad_destino}`;
            });
        } catch (error) {
            mostrarMensaje('mensajes', `Error cargando catálogos: ${error.message}`, 'error');
        }
    }

    async function cargarViajes() {
        try {
            const res = await apiFetch(API_URLS.rutas, '/programaciones', { method: 'GET' });
            renderizarViajes(res.data || []);
        } catch (error) {
            mostrarMensaje('mensajes', error.message, 'error');
        }
    }

    function renderizarViajes(lista) {
        if (lista.length === 0) {
            tablaViajes.innerHTML = '<tr><td colspan="7">No hay viajes programados.</td></tr>';
            return;
        }

        tablaViajes.innerHTML = lista.map((p) => `
            <tr>
                <td>${p.id}</td>
                <td>${mapaConductores[p.conductor_id] || `ID ${p.conductor_id}`}</td>
                <td>${mapaVehiculos[p.vehiculo_id] || `ID ${p.vehiculo_id}`}</td>
                <td>${mapaRutas[p.ruta_id] || `ID ${p.ruta_id}`}</td>
                <td>${p.fecha_salida} ${p.hora_salida}</td>
                <td><span class="insignia ${claseInsignia(p.estado)}">${p.estado}</span></td>
                <td>
                    <div style="display: flex; gap: 6px; flex-wrap: wrap;">
                        <button class="btn btn--primario" onclick="iniciarViaje(${p.id})">Iniciar</button>
                        <button class="btn" onclick="abrirNovedad(${p.id}, '${p.estado}')">Novedad / Estado</button>
                        <button class="btn btn--primario" onclick="finalizarViaje(${p.id})">Finalizar</button>
                        <button class="btn" onclick="verSeguimiento(${p.id})">Seguimiento</button>
                    </div>
                </td>
            </tr>
        `).join('');
    }

    window.iniciarViaje = async (programacionId) => {
        try {
            const res = await apiFetch(API_URLS.viajes, `/viajes/${programacionId}/iniciar`, {
                method: 'POST',
                body: JSON.stringify({})
            });
            mostrarMensaje('mensajes', res.mensaje || 'Viaje iniciado', 'ok');
            await cargarViajes();
            verSeguimiento(programacionId);
        } catch (error) {
            mostrarMensaje('mensajes', error.message, 'error');
        }
    };

    window.finalizarViaje = async (programacionId) => {
        try {
            const res = await apiFetch(API_URLS.viajes, `/viajes/${programacionId}/finalizar`, {
                method: 'POST',
                body: JSON.stringify({})
            });
            mostrarMensaje('mensajes', res.mensaje || 'Viaje finalizado', 'ok');
            await cargarViajes();
            verSeguimiento(programacionId);
        } catch (error) {
            mostrarMensaje('mensajes', error.message, 'error');
        }
    };

    window.abrirNovedad = (programacionId, estadoActual) => {
        const ahora = new Date();
        const fecha = ahora.toISOString().split('T')[0];
        const hora = ahora.toTimeString().slice(0, 8);

        document.getElementById('novedad-programacion-id').value = programacionId;
        document.getElementById('novedad-estado').value = estadoActual;
        document.getElementById('novedad-fecha').value = fecha;
        document.getElementById('novedad-hora').value = hora;
        document.getElementById('novedad-texto').value = '';
        document.getElementById('titulo-novedad').textContent = `Registrar Novedad — Viaje #${programacionId}`;

        panelNovedad.style.display = 'block';
        panelNovedad.scrollIntoView({ behavior: 'smooth' });
    };

    window.verSeguimiento = async (programacionId) => {
        try {
            const res = await apiFetch(API_URLS.viajes, `/viajes/${programacionId}/seguimiento`, {
                method: 'GET'
            });
            const data = res.data;
            const historial = data.historial || [];

            document.getElementById('titulo-seguimiento').textContent = `Historial del Viaje #${programacionId}`;
            document.getElementById('estado-actual-seguimiento').innerHTML =
                `<span class="insignia ${claseInsignia(data.estado_actual)}">Estado actual: ${data.estado_actual}</span>`;

            if (historial.length === 0) {
                tablaSeguimiento.innerHTML = '<tr><td colspan="5">Sin novedades registradas para este viaje.</td></tr>';
            } else {
                tablaSeguimiento.innerHTML = historial.map((s) => `
                    <tr>
                        <td>${s.id}</td>
                        <td>${s.fecha}</td>
                        <td>${s.hora}</td>
                        <td><span class="insignia ${claseInsignia(s.estado)}">${s.estado}</span></td>
                        <td>${s.novedad || '-'}</td>
                    </tr>
                `).join('');
            }

            panelSeguimiento.style.display = 'block';
        } catch (error) {
            mostrarMensaje('mensajes', error.message, 'error');
        }
    };

    formNovedad.addEventListener('submit', async (e) => {
        e.preventDefault();

        const programacionId = document.getElementById('novedad-programacion-id').value;
        const horaRaw = document.getElementById('novedad-hora').value;
        const hora = horaRaw.length === 5 ? `${horaRaw}:00` : horaRaw;

        const payload = {
            estado: document.getElementById('novedad-estado').value,
            fecha: document.getElementById('novedad-fecha').value,
            hora,
            novedad: document.getElementById('novedad-texto').value.trim()
        };

        try {
            const res = await apiFetch(API_URLS.viajes, `/viajes/${programacionId}/novedades`, {
                method: 'POST',
                body: JSON.stringify(payload)
            });
            mostrarMensaje('mensajes', res.mensaje || 'Novedad registrada', 'ok');
            panelNovedad.style.display = 'none';
            await cargarViajes();
            verSeguimiento(programacionId);
        } catch (error) {
            mostrarMensaje('mensajes', error.message, 'error');
        }
    });

    btnCerrarNovedad.addEventListener('click', () => {
        panelNovedad.style.display = 'none';
    });

    await cargarCatalogos();
    await cargarViajes();
});
