document.addEventListener('DOMContentLoaded', async () => {
    const usuario = await verificarAutenticacion();
    if (!usuario) return;

    inicializarNavegacion();

    const form = document.getElementById('form-ruta');
    const formFiltros = document.getElementById('form-filtros');
    const btnCancelar = document.getElementById('btn-cancelar');
    const btnLimpiar = document.getElementById('btn-limpiar');
    const tabla = document.getElementById('tabla-rutas');

    async function cargarRutas(filtros = {}) {
        const params = new URLSearchParams();
        if (filtros.ciudad) params.append('ciudad', filtros.ciudad);

        const query = params.toString() ? `?${params.toString()}` : '';

        try {
            const res = await apiFetch(API_URLS.rutas, `/rutas${query}`, { method: 'GET' });
            renderizarTabla(res.data || []);
        } catch (error) {
            mostrarMensaje('mensajes', error.message, 'error');
        }
    }

    function renderizarTabla(lista) {
        if (lista.length === 0) {
            tabla.innerHTML = '<tr><td colspan="7">No se encontraron rutas.</td></tr>';
            return;
        }

        tabla.innerHTML = lista.map((r) => `
            <tr>
                <td>${r.id}</td>
                <td>${r.ciudad_origen}</td>
                <td>${r.ciudad_destino}</td>
                <td>${r.distancia}</td>
                <td><span class="insignia insignia--info">${r.tiempo_estimado}</span></td>
                <td>${r.observaciones || '-'}</td>
                <td>
                    <button class="btn btn--primario" onclick="editarRuta(${r.id})">Editar</button>
                </td>
            </tr>
        `).join('');
    }

    function resetearFormulario() {
        form.reset();
        document.getElementById('ruta-id').value = '';
        document.getElementById('ciudad_origen').disabled = false;
        document.getElementById('ciudad_destino').disabled = false;
        document.getElementById('titulo-form').textContent = 'Registrar Ruta';
        document.getElementById('btn-guardar').textContent = 'Guardar Ruta';
        btnCancelar.style.display = 'none';
    }

    window.editarRuta = async (id) => {
        try {
            const res = await apiFetch(API_URLS.rutas, `/rutas/${id}`, { method: 'GET' });
            const r = res.data;

            document.getElementById('ruta-id').value = r.id;
            document.getElementById('ciudad_origen').value = r.ciudad_origen;
            document.getElementById('ciudad_destino').value = r.ciudad_destino;
            document.getElementById('ciudad_origen').disabled = true;
            document.getElementById('ciudad_destino').disabled = true;
            document.getElementById('distancia').value = r.distancia;
            document.getElementById('tiempo_estimado').value = r.tiempo_estimado;
            document.getElementById('observaciones').value = r.observaciones || '';

            document.getElementById('titulo-form').textContent = `Editar Ruta #${r.id}`;
            document.getElementById('btn-guardar').textContent = 'Actualizar Ruta';
            btnCancelar.style.display = 'inline-block';
            window.scrollTo({ top: 0, behavior: 'smooth' });
        } catch (error) {
            mostrarMensaje('mensajes', error.message, 'error');
        }
    };

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const id = document.getElementById('ruta-id').value;
        const distancia = parseFloat(document.getElementById('distancia').value);

        if (isNaN(distancia) || distancia <= 0) {
            mostrarMensaje('mensajes', 'La distancia debe ser mayor a cero.', 'error');
            return;
        }

        const payload = {
            distancia,
            tiempo_estimado: document.getElementById('tiempo_estimado').value.trim(),
            observaciones: document.getElementById('observaciones').value.trim() || null
        };

        if (!id) {
            payload.ciudad_origen = document.getElementById('ciudad_origen').value.trim();
            payload.ciudad_destino = document.getElementById('ciudad_destino').value.trim();
        }

        try {
            if (id) {
                const res = await apiFetch(API_URLS.rutas, `/rutas/${id}`, {
                    method: 'PUT',
                    body: JSON.stringify(payload)
                });
                mostrarMensaje('mensajes', res.mensaje || 'Ruta actualizada', 'ok');
            } else {
                const res = await apiFetch(API_URLS.rutas, '/rutas', {
                    method: 'POST',
                    body: JSON.stringify(payload)
                });
                mostrarMensaje('mensajes', res.mensaje || 'Ruta registrada', 'ok');
            }

            resetearFormulario();
            cargarRutas();
        } catch (error) {
            mostrarMensaje('mensajes', error.message, 'error');
        }
    });

    btnCancelar.addEventListener('click', resetearFormulario);

    formFiltros.addEventListener('submit', (e) => {
        e.preventDefault();
        cargarRutas({
            ciudad: document.getElementById('filtro-ciudad').value.trim()
        });
    });

    btnLimpiar.addEventListener('click', () => {
        formFiltros.reset();
        cargarRutas();
    });

    cargarRutas();
});
