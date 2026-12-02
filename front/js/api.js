const API_URLS = {
    auth: 'http://localhost:8001',
    conductores: 'http://localhost:8002',
    vehiculos: 'http://localhost:8003',
    rutas: 'http://localhost:8004',
    viajes: 'http://localhost:8005'
};

function guardarSesion(token, usuario) {
    localStorage.setItem('logitrans_token', token);
    localStorage.setItem('logitrans_usuario', JSON.stringify(usuario));
}

function obtenerToken() {
    return localStorage.getItem('logitrans_token') || '';
}

function obtenerUsuario() {
    const raw = localStorage.getItem('logitrans_usuario');
    if (!raw) return null;
    try {
        return JSON.parse(raw);
    } catch {
        return null;
    }
}

function limpiarSesion() {
    localStorage.removeItem('logitrans_token');
    localStorage.removeItem('logitrans_usuario');
}

function mostrarMensaje(contenedorId, texto, tipo = 'ok') {
    const contenedor = document.getElementById(contenedorId);
    if (!contenedor) return;
    const clase = tipo === 'ok' ? 'alerta--ok' : 'alerta--error';
    contenedor.innerHTML = `<div class="alerta ${clase}">${texto}</div>`;
}

async function apiFetch(baseUrl, endpoint, options = {}) {
    const token = obtenerToken();
    const headers = {
        'Content-Type': 'application/json',
        ...(options.headers || {})
    };

    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${baseUrl}${endpoint}`, {
        ...options,
        headers
    });

    const data = await response.json().catch(() => ({}));

    if (response.status === 401 && endpoint !== '/login') {
        limpiarSesion();
        window.location.href = 'index.html';
        throw new Error(data.mensaje || 'Sesión expirada');
    }

    if (!response.ok || data.ok === false) {
        throw new Error(data.mensaje || 'Error en la solicitud');
    }

    return data;
}

async function verificarAutenticacion() {
    const token = obtenerToken();
    if (!token) {
        window.location.href = 'index.html';
        return null;
    }

    try {
        const res = await apiFetch(API_URLS.auth, '/validar-sesion', { method: 'GET' });
        return res.usuario;
    } catch {
        limpiarSesion();
        window.location.href = 'index.html';
        return null;
    }
}

async function cerrarSesion() {
    try {
        await apiFetch(API_URLS.auth, '/logout', { method: 'POST' });
    } catch {
        // Ignorar errores al cerrar sesión si el token ya expiró
    } finally {
        limpiarSesion();
        window.location.href = 'index.html';
    }
}

function inicializarNavegacion() {
    const btnLogout = document.getElementById('btn-logout');
    if (btnLogout) {
        btnLogout.addEventListener('click', (e) => {
            e.preventDefault();
            cerrarSesion();
        });
    }

    const usuario = obtenerUsuario();
    const infoUsuario = document.getElementById('info-usuario');
    if (infoUsuario && usuario) {
        infoUsuario.textContent = `${usuario.nombre} (${usuario.rol})`;
    }
}
