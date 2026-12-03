document.addEventListener('DOMContentLoaded', async () => {
    const usuario = await verificarAutenticacion();
    if (!usuario) return;

    inicializarNavegacion();

    const form = document.getElementById('form-conductor');
    const formFiltros = document.getElementById('form-filtros');
    const btnCancelar = document.getElementById('btn-cancelar');
    const btnLimpiar = document.getElementById('btn-limpiar');
    const tabla = document.getElementById('tabla-conductores');

    function claseInsignia(estado) {
        if (estado === 'disponible') return 'insignia--ok';
        if (estado === 'en_ruta') return 'insignia--pendiente';
        return 'insignia--no';
    }

    async function cargarConductores(filtros = {}) {
        const params = new URLSearchParams();
        if (filtros.documento) params.append('documento', filtros.documento);
        if (filtros.numero_licencia) params.append('numero_licencia', filtros.numero_licencia);
        if (filtros.estado) params.append('estado', filtros.estado);

        const query = params.toString() ? `?${params.toString()}` : '';

        try {
            const res = await apiFetch(API_URLS.conductores, `/conductores${query}`, { method: 'GET' });
            renderizarTabla(res.data || []);
        } catch (error) {
            mostrarMensaje('mensajes', error.message, 'error');
        }
    }

    function renderizarTabla(lista) {
        if (lista.length === 0) {
            tabla.innerHTML = '<tr><td colspan="9">No se encontraron conductores.</td></tr>';
            return;
        }

        tabla.innerHTML = lista.map((c) => `
            <tr>
                <td>${c.id}</td>
                <td>${c.nombres} ${c.apellidos}</td>
                <td>${c.documento}</td>
                <td>${c.telefono}</td>
                <td>${c.correo}</td>
                <td>${c.numero_licencia} (${c.categoria_licencia})</td>
                <td>${c.fecha_vencimiento_licencia}</td>
                <td><span class="insignia ${claseInsignia(c.estado)}">${c.estado}</span></td>
                <td>
                    <div style="display: flex; gap: 6px; flex-wrap: wrap;">
                        <button class="btn btn--primario" onclick="editarConductor(${c.id})">Editar</button>
                        <select onchange="cambiarEstadoConductor(${c.id}, this.value)" style="padding: 6px; border-radius: 6px;">
                            <option value="">Estado...</option>
                            <option value="disponible">Disponible</option>
                            <option value="en_ruta">En ruta</option>
                            <option value="inactivo">Inactivo</option>
                        </select>
                    </div>
                </td>
            </tr>
        `).join('');
    }

    function resetearFormulario() {
        form.reset();
        document.getElementById('conductor-id').value = '';
        document.getElementById('titulo-form').textContent = 'Registrar Conductor';
        document.getElementById('btn-guardar').textContent = 'Guardar Conductor';
        btnCancelar.style.display = 'none';
    }

    window.editarConductor = async (id) => {
        try {
            const res = await apiFetch(API_URLS.conductores, `/conductores/${id}`, { method: 'GET' });
            const c = res.data;

            document.getElementById('conductor-id').value = c.id;
            document.getElementById('nombres').value = c.nombres;
            document.getElementById('apellidos').value = c.apellidos;
            document.getElementById('documento').value = c.documento;
            document.getElementById('telefono').value = c.telefono;
            document.getElementById('correo').value = c.correo;
            document.getElementById('numero_licencia').value = c.numero_licencia;
            document.getElementById('categoria_licencia').value = c.categoria_licencia;
            document.getElementById('fecha_vencimiento_licencia').value = c.fecha_vencimiento_licencia;
            document.getElementById('estado').value = c.estado;

            document.getElementById('titulo-form').textContent = `Editar Conductor #${c.id}`;
            document.getElementById('btn-guardar').textContent = 'Actualizar Conductor';
            btnCancelar.style.display = 'inline-block';
            window.scrollTo({ top: 0, behavior: 'smooth' });
        } catch (error) {
            mostrarMensaje('mensajes', error.message, 'error');
        }
    };

    window.cambiarEstadoConductor = async (id, estado) => {
        if (!estado) return;
        try {
            const res = await apiFetch(API_URLS.conductores, `/conductores/${id}/estado`, {
                method: 'PATCH',
                body: JSON.stringify({ estado })
            });
            mostrarMensaje('mensajes', res.mensaje || 'Estado actualizado', 'ok');
            cargarConductores();
        } catch (error) {
            mostrarMensaje('mensajes', error.message, 'error');
        }
    };

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const id = document.getElementById('conductor-id').value;
        const payload = {
            nombres: document.getElementById('nombres').value.trim(),
            apellidos: document.getElementById('apellidos').value.trim(),
            documento: document.getElementById('documento').value.trim(),
            telefono: document.getElementById('telefono').value.trim(),
            correo: document.getElementById('correo').value.trim(),
            numero_licencia: document.getElementById('numero_licencia').value.trim(),
            categoria_licencia: document.getElementById('categoria_licencia').value.trim(),
            fecha_vencimiento_licencia: document.getElementById('fecha_vencimiento_licencia').value,
            estado: document.getElementById('estado').value
        };

        const hoy = new Date().toISOString().split('T')[0];
        if (payload.fecha_vencimiento_licencia < hoy) {
            mostrarMensaje('mensajes', 'La fecha de vencimiento de la licencia no puede estar vencida.', 'error');
            return;
        }

        try {
            if (id) {
                const res = await apiFetch(API_URLS.conductores, `/conductores/${id}`, {
                    method: 'PUT',
                    body: JSON.stringify(payload)
                });
                mostrarMensaje('mensajes', res.mensaje || 'Conductor actualizado', 'ok');
            } else {
                const res = await apiFetch(API_URLS.conductores, '/conductores', {
                    method: 'POST',
                    body: JSON.stringify(payload)
                });
                mostrarMensaje('mensajes', res.mensaje || 'Conductor registrado', 'ok');
            }

            resetearFormulario();
            cargarConductores();
        } catch (error) {
            mostrarMensaje('mensajes', error.message, 'error');
        }
    });

    btnCancelar.addEventListener('click', resetearFormulario);

    formFiltros.addEventListener('submit', (e) => {
        e.preventDefault();
        cargarConductores({
            documento: document.getElementById('filtro-documento').value.trim(),
            numero_licencia: document.getElementById('filtro-licencia').value.trim(),
            estado: document.getElementById('filtro-estado').value
        });
    });

    btnLimpiar.addEventListener('click', () => {
        formFiltros.reset();
        cargarConductores();
    });

    cargarConductores();
});
