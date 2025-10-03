// js/admin.js (Tu lógica funcional + mejoras)

document.addEventListener('DOMContentLoaded', () => {

    // --- MANEJO DE ELEMENTOS DEL DOM ---
    const loginForm = document.getElementById('login-form');
    const logoutButton = document.getElementById('logout-button');
    const uploadForm = document.getElementById('upload-form');
    const adminTrabajosLista = document.getElementById('admin-trabajos-lista');
    const archivoInput = document.getElementById('archivo');
    const fileNameDisplay = document.getElementById('file-name-display');

    // --- FUNCIONES PRINCIPALES ---

    // Proteger la ruta de admin
    async function protegerRutaAdmin() {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session && document.body.classList.contains('admin-page')) { // Asume que admin.html tiene <body class="admin-page">
            window.location.href = 'login.html';
        }
    }

    // Cargar y mostrar los trabajos en el panel
    async function cargarTrabajosAdmin() {
        if (!adminTrabajosLista) return;
        
        const { data, error } = await supabase.from('trabajos').select('*').order('semana', { ascending: true });
        
        if (error) {
            console.error('Error al cargar trabajos:', error);
            return;
        }
        
        adminTrabajosLista.innerHTML = ''; // Limpiar lista
        data.forEach(trabajo => {
            const card = document.createElement('div');
            card.className = 'admin-trabajo-card';
            card.innerHTML = `
                <div class="trabajo-info">
                    <strong>${trabajo.titulo}</strong> (Semana ${trabajo.semana})
                </div>
                <button class="btn-danger" data-id="${trabajo.id}" data-file="${trabajo.nombre_archivo}">Eliminar</button>
            `;
            adminTrabajosLista.appendChild(card);
        });
    }

    // --- EVENT LISTENERS (ESCUCHADORES DE EVENTOS) ---

    // Listener para el formulario de login
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;
            const { error } = await supabase.auth.signInWithPassword({ email, password });

            if (error) {
                document.getElementById('error-message').textContent = 'Error: ' + error.message;
            } else {
                window.location.href = 'admin.html';
            }
        });
    }

    // Listener para el botón de cerrar sesión
    if (logoutButton) {
        logoutButton.addEventListener('click', async () => {
            await supabase.auth.signOut();
            window.location.href = 'index.html';
        });
    }

    // Listener para el formulario de subida de archivos
    if (uploadForm) {
        const semanaSelect = document.getElementById('semana');
        for (let i = 1; i <= 16; i++) {
            semanaSelect.innerHTML += `<option value="${i}">Semana ${i}</option>`;
        }

        uploadForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const titulo = document.getElementById('titulo').value;
            const descripcion = document.getElementById('descripcion').value;
            const semana = document.getElementById('semana').value;
            const archivo = document.getElementById('archivo').files[0];

            if (!archivo) {
                alert('Por favor, selecciona un archivo.');
                return;
            }
            
            const nombreArchivo = `semana-${semana}/${Date.now()}-${archivo.name}`;
            const { data: uploadData, error: uploadError } = await supabase.storage
                .from('archivos-trabajos')
                .upload(nombreArchivo, archivo);

            if (uploadError) {
                console.error('Error al subir archivo:', uploadError);
                alert('Error al subir el archivo.');
                return;
            }
            
            const { data: urlData } = supabase.storage
                .from('archivos-trabajos')
                .getPublicUrl(uploadData.path);
                
            const { error: dbError } = await supabase.from('trabajos').insert({
                titulo,
                descripcion,
                semana,
                url_descarga: urlData.publicUrl,
                nombre_archivo: nombreArchivo
            });

            if (dbError) {
                console.error('Error al guardar en DB:', dbError);
                alert('Error al guardar la información.');
            } else {
                alert('Trabajo agregado con éxito!');
                uploadForm.reset();
                fileNameDisplay.textContent = 'Seleccionar archivo...'; // Resetea el texto del archivo
                cargarTrabajosAdmin();
            }
        });
    }

    // Listener para mostrar el nombre del archivo seleccionado
    if (archivoInput && fileNameDisplay) {
        archivoInput.addEventListener('change', () => {
            fileNameDisplay.textContent = archivoInput.files.length > 0 ? archivoInput.files[0].name : 'Seleccionar archivo...';
        });
    }

    // Listener para eliminar trabajos (usando delegación de eventos)
    if (adminTrabajosLista) {
        adminTrabajosLista.addEventListener('click', async (e) => {
            if (e.target.classList.contains('btn-danger')) {
                const id = e.target.dataset.id;
                const nombreArchivo = e.target.dataset.file;
                
                if (!confirm('¿Estás seguro de que quieres eliminar este trabajo?')) return;
                
                const { error: dbError } = await supabase.from('trabajos').delete().eq('id', id);
                if (dbError) {
                    alert('Error al eliminar de la base de datos.');
                    return;
                }
                
                const { error: storageError } = await supabase.storage.from('archivos-trabajos').remove([nombreArchivo]);
                if (storageError) {
                    alert('Error al eliminar el archivo del almacenamiento.');
                }
                
                cargarTrabajosAdmin();
            }
        });
    }

    // --- EJECUCIÓN INICIAL ---
    protegerRutaAdmin();
    cargarTrabajosAdmin();
});