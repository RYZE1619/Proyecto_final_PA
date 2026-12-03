document.addEventListener('DOMContentLoaded', async () => {
    const usuario = await verificarAutenticacion();
    if (!usuario) return;

    inicializarNavegacion();

    const form = document.getElementById('form-programacion');
    const formFiltros = document.getElementById('form-filtros');
    const btnCancelar = document.getElementById('btn-cancelar');
    const btnLimpiar = document.getElementById('btn-limpiar');
    const tabla = document.getElementById('tabla-programaciones');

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

            const selectCond = document.getElementById('conductor_id');
            const filtroCond = document.getElementById('filtro-conductor');
            (resCond.data || []).forEach((c) => {
                mapaConductores[c.id] = `${c.nombres} ${c.apellidos}`;
                const texto = `${c.nombres} ${c.apellidos} (${c.estado})`;
                selectCond.innerHTML += `<option value="${c.id}">${texto}</option>`;
                filtroCond.innerHTML += `<option value="${c.id}">${c.nombres} ${c.apellidos}</option>`;
            });

            const selectVeh = document.getElementById('vehiculo_id');
            const filtroVeh = document.getElementById('filtro-vehiculo');
            (resVeh.data || []).forEach((v) => {
                mapaVehiculos[v.id] = `${v.placa} - ${v.tipo_vehiculo}`;
                const texto = `${v.placa} - ${v.marca} ${v.tipo_vehiculo} (${v.estado})`;
                selectVeh.innerHTML += `<option value="${v.id}">${texto}</option>`;
                filtroVeh.innerHTML += `<option value="${v.id}">${v.placa} - ${v.tipo_vehiculo}</option>`;
            });

            const selectRuta = document.getElementById('ruta_id');
            (resRut.data || []).forEach((r) => {
                mapaRutas[r.id] = `${r.ciudad_origen} -> ${r.ciudad_destino}`;
                selectRuta.innerHTML += `<option value="${r.id}">${r.ciudad_origen} -> ${r.ciudad_destino} (${r.tiempo_estimado})</option>`;
            });
        } catch (error) {
            mostrarMensaje('mensajes', `Error cargando catálogos: ${error.message}`, 'error');
        }
    }

    async function cargarProgramaciones(filtros = {}) {
        const params = new URLSearchParams();
        if (filtros.conductor_id) params.append('conductor_id', filtros.conductor_id);
        if (filtros.vehiculo_id) params.append('vehiculo_id', filtros.vehiculo_id);
        if (filtros.estado) params.append('estado', filtros.estado);
        if (filtros.fecha_salida) params.append('fecha_salida', filtros.fecha_salida);

        const query = params.toString() ? `?${params.toString()}` : '';

        try {
            const res = await apiFetch(API_URLS.rutas, `/programaciones${query}`, { method: 'GET' });
            renderizarTabla(res.data || []);
        } catch (error) {
            mostrarMensaje('mensajes', error.message, 'error');
        }
    }

    function renderizarTabla(lista) {
        if (lista.length === 0) {
            tabla.innerHTML = '<tr><td colspan="9">No se encontraron viajes programados.</td></tr>';
            return;
        }

        tabla.innerHTML = lista.map((p) => `
            <tr>
                <td>${p.id}</td>
                <td>${mapaConductores[p.conductor_id] || `ID ${p.conductor_id}`}</td>
                <td>${mapaVehiculos[p.vehiculo_id] || `ID ${p.vehiculo_id}`}</td>
                <td>${mapaRutas[p.ruta_id] || `ID ${p.ruta_id}`}</td>
                <td>${p.fecha_salida} ${p.hora_salida}</td>
                <td>${p.fecha_estimada_llegada}</td>
                <td>${p.observaciones || '-'}</td>
                <td><span class="insignia ${claseInsignia(p.estado)}">${p.estado}</span></td>
                <td>
                    ${(p.estado !== 'finalizado' && p.estado !== 'cancelado')
                        ? `<button class="btn btn--primario" onclick="reprogramarViaje(${p.id})">Reprogramar</button>`
                        : '-'}
                </td>
            </tr>
        `).join('');
    }

    function resetearFormulario() {
        form.reset();
        document.getElementById('programacion-id').value = '';
        document.getElementById('ruta_id').disabled = false;
        document.getElementById('titulo-form').textContent = 'Programar Viaje';
        document.getElementById('btn-guardar').textContent = 'Programar Viaje';
        btnCancelar.style.display = 'none';
    }

    window.reprogramarViaje = async (id) => {
        try {
            const res = await apiFetch(API_URLS.rutas, `/programaciones/${id}`, { method: 'GET' });
            const p = res.data;

            document.getElementById('programacion-id').value = p.id;
            document.getElementById('conductor_id').value = p.conductor_id;
            document.getElementById('vehiculo_id').value = p.vehiculo_id;
            document.getElementById('ruta_id').value = p.ruta_id;
            document.getElementById('ruta_id').disabled = true;
            document.getElementById('fecha_salida').value = p.fecha_salida;
            document.getElementById('hora_salida').value = p.hora_salida;
            document.getElementById('fecha_estimada_llegada').value = p.fecha_estimada_llegada;
            document.getElementById('observaciones').value = p.observaciones || '';

            document.getElementById('titulo-form').textContent = `Reprogramar Viaje #${p.id}`;
            document.getElementById('btn-guardar').textContent = 'Guardar Reprogramación';
            btnCancelar.style.display = 'inline-block';
            window.scrollTo({ top: 0, behavior: 'smooth' });
        } catch (error) {
            mostrarMensaje('mensajes', error.message, 'error');
        }
    };

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const id = document.getElementById('programacion-id').value;
        const fechaSalida = document.getElementById('fecha_salida').value;
        const fechaLlegada = document.getElementById('fecha_estimada_llegada').value;

        if (fechaLlegada < fechaSalida) {
            mostrarMensaje('mensajes', 'La fecha estimada de llegada no puede ser anterior a la fecha de salida.', 'error');
            return;
        }

        const horaRaw = document.getElementById('hora_salida').value;
        const horaSalida = horaRaw.length === 5 ? `${horaRaw}:00` : horaRaw;

        const payload = {
            conductor_id: parseInt(document.getElementById('conductor_id').value, 10),
            vehiculo_id: parseInt(document.getElementById('vehiculo_id').value, 10),
            fecha_salida: fechaSalida,
            hora_salida: horaSalida,
            fecha_estimada_llegada: fechaLlegada,
            observaciones: document.getElementById('observaciones').value.trim() || null
        };

        if (!id) {
            payload.ruta_id = parseInt(document.getElementById('ruta_id').value, 10);
        }

        try {
            if (id) {
                const res = await apiFetch(API_URLS.rutas, `/programaciones/${id}`, {
                    method: 'PUT',
                    body: JSON.stringify(payload)
                });
                mostrarMensaje('mensajes', res.mensaje || 'Viaje reprogramado', 'ok');
            } else {
                const res = await apiFetch(API_URLS.rutas, '/programaciones', {
                    method: 'POST',
                    body: JSON.stringify(payload)
                });
                mostrarMensaje('mensajes', res.mensaje || 'Viaje programado', 'ok');
            }

            resetearFormulario();
            cargarProgramaciones();
        } catch (error) {
            mostrarMensaje('mensajes', error.message, 'error');
        }
    });

    btnCancelar.addEventListener('click', resetearFormulario);

    formFiltros.addEventListener('submit', (e) => {
        e.preventDefault();
        cargarProgramaciones({
            conductor_id: document.getElementById('filtro-conductor').value,
            vehiculo_id: document.getElementById('filtro-vehiculo').value,
            estado: document.getElementById('filtro-estado').value,
            fecha_salida: document.getElementById('filtro-fecha').value
        });
    });

    btnLimpiar.addEventListener('click', () => {
        formFiltros.reset();
        cargarProgramaciones();
    });

    await cargarCatalogos();
    await cargarProgramaciones();
});
