document.addEventListener('DOMContentLoaded', async () => {
    const token = obtenerToken();
    if (token) {
        try {
            await apiFetch(API_URLS.auth, '/validar-sesion', { method: 'GET' });
            window.location.href = 'conductores.html';
            return;
        } catch {
            limpiarSesion();
        }
    }

    const form = document.getElementById('form-login');
    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const usuario = document.getElementById('usuario').value.trim();
        const contrasena = document.getElementById('contrasena').value;

        if (!usuario || !contrasena) {
            mostrarMensaje('mensajes', 'Debe ingresar usuario o correo y contraseña.', 'error');
            return;
        }

        try {
            const res = await apiFetch(API_URLS.auth, '/login', {
                method: 'POST',
                body: JSON.stringify({ usuario, contrasena })
            });

            guardarSesion(res.token, res.usuario);

            document.getElementById('mensajes').innerHTML = '';
            document.getElementById('pantalla-carga').classList.add('pantalla-carga--visible');

            setTimeout(() => {
                window.location.href = 'conductores.html';
            }, 1000);
        } catch (error) {
            mostrarMensaje('mensajes', error.message, 'error');
        }
    });
});
