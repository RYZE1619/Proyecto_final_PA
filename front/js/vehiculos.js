document.addEventListener('DOMContentLoaded', async () => {
    const usuario = await verificarAutenticacion();
    if (!usuario) return;

    inicializarNavegacion();

    const form = document.getElementById('form-vehiculo');
    const formFiltros = document.getElementById('form-filtros');
    const btnCancelar = document.getElementById('btn-cancelar');
    const btnLimpiar = document.getElementById('btn-limpiar');
    const tabla = document.getElementById('tabla-vehiculos');

    function claseInsignia(estado) {
        if (estado === 'disponible') return 'insignia--ok';
        if (estado === 'en_ruta' || estado === 'mantenimiento') return 'insignia--pendiente';
        return 'insignia--no';
    }

    async function cargarVehiculos(filtros = {}) {
        const params = new URLSearchParams();
        if (filtros.placa) params.append('placa', filtros.placa);
        if (filtros.tipo_vehiculo) params.append('tipo_vehiculo', filtros.tipo_vehiculo);
        if (filtros.estado) params.append('estado', filtros.estado);

        const query = params.toString() ? `?${params.toString()}` : '';

        try {
            const res = await apiFetch(API_URLS.vehiculos, `/vehiculos${query}`, { method: 'GET' });
            renderizarTabla(res.data || []);
        } catch (error) {
            mostrarMensaje('mensajes', error.message, 'error');
        }
    }

    function renderizarTabla(lista) {
        if (lista.length === 0) {
            tabla.innerHTML = '<tr><td colspan="8">No se encontraron vehículos.</td></tr>';
            return;
        }

        tabla.innerHTML = lista.map((v) => `
            <tr>
                <td>${v.id}</td>
                <td>${v.placa}</td>
                <td>${v.tipo_vehiculo}</td>
                <td>${v.capacidad_carga}</td>
                <td>${v.modelo}</td>
                <td>${v.marca}</td>
                <td><span class="insignia ${claseInsignia(v.estado)}">${v.estado}</span></td>
                <td>
                    <button class="btn btn--primario" onclick="editarVehiculo(${v.id})">Editar</button>
                </td>
            </tr>
        `).join('');
    }

    function resetearFormulario() {
        form.reset();
        document.getElementById('vehiculo-id').value = '';
        document.getElementById('titulo-form').textContent = 'Registrar Vehículo';
        document.getElementById('btn-guardar').textContent = 'Guardar Vehículo';
        btnCancelar.style.display = 'none';
    }

    window.editarVehiculo = async (id) => {
        try {
            const res = await apiFetch(API_URLS.vehiculos, `/vehiculos/${id}`, { method: 'GET' });
            const v = res.data;

            document.getElementById('vehiculo-id').value = v.id;
            document.getElementById('placa').value = v.placa;
            document.getElementById('tipo_vehiculo').value = v.tipo_vehiculo;
            document.getElementById('capacidad_carga').value = v.capacidad_carga;
            document.getElementById('modelo').value = v.modelo;
            document.getElementById('marca').value = v.marca;
            document.getElementById('estado').value = v.estado;

            document.getElementById('titulo-form').textContent = `Editar Vehículo #${v.id}`;
            document.getElementById('btn-guardar').textContent = 'Actualizar Vehículo';
            btnCancelar.style.display = 'inline-block';
            window.scrollTo({ top: 0, behavior: 'smooth' });
        } catch (error) {
            mostrarMensaje('mensajes', error.message, 'error');
        }
    };

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const id = document.getElementById('vehiculo-id').value;
        const capacidad = parseFloat(document.getElementById('capacidad_carga').value);

        if (isNaN(capacidad) || capacidad <= 0) {
            mostrarMensaje('mensajes', 'La capacidad de carga debe ser mayor a cero.', 'error');
            return;
        }

        const payload = {
            placa: document.getElementById('placa').value.trim().toUpperCase(),
            tipo_vehiculo: document.getElementById('tipo_vehiculo').value.trim(),
            capacidad_carga: capacidad,
            modelo: document.getElementById('modelo').value.trim(),
            marca: document.getElementById('marca').value.trim(),
            estado: document.getElementById('estado').value
        };

        try {
            if (id) {
                const res = await apiFetch(API_URLS.vehiculos, `/vehiculos/${id}`, {
                    method: 'PUT',
                    body: JSON.stringify(payload)
                });
                mostrarMensaje('mensajes', res.mensaje || 'Vehículo actualizado', 'ok');
            } else {
                const res = await apiFetch(API_URLS.vehiculos, '/vehiculos', {
                    method: 'POST',
                    body: JSON.stringify(payload)
                });
                mostrarMensaje('mensajes', res.mensaje || 'Vehículo registrado', 'ok');
            }

            resetearFormulario();
            cargarVehiculos();
        } catch (error) {
            mostrarMensaje('mensajes', error.message, 'error');
        }
    });

    btnCancelar.addEventListener('click', resetearFormulario);

    formFiltros.addEventListener('submit', (e) => {
        e.preventDefault();
        cargarVehiculos({
            placa: document.getElementById('filtro-placa').value.trim(),
            tipo_vehiculo: document.getElementById('filtro-tipo').value.trim(),
            estado: document.getElementById('filtro-estado').value
        });
    });

    btnLimpiar.addEventListener('click', () => {
        formFiltros.reset();
        cargarVehiculos();
    });

    cargarVehiculos();
});
