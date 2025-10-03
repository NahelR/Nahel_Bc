// js/main.js (Versión Final con Corrección de Visor)

document.addEventListener('DOMContentLoaded', () => {

    const contenedorSemanas = document.getElementById('contenedor-semanas');
    const modal = document.getElementById('file-viewer-modal');
    const iframe = document.getElementById('file-iframe');
    const closeButton = document.querySelector('.close-button');
    const modalTitle = document.querySelector('.modal-header span');

    async function cargarTrabajos() {
        const { data, error } = await supabase
            .from('trabajos')
            .select('*')
            .order('semana', { ascending: true });

        if (error) {
            console.error('Error al cargar trabajos:', error);
            contenedorSemanas.innerHTML = `<p class="error">No se pudieron cargar los trabajos.</p>`;
            return;
        }

        if (data.length === 0) {
            contenedorSemanas.innerHTML = `<p>Aún no hay trabajos para mostrar.</p>`;
            return;
        }

        contenedorSemanas.innerHTML = '';

        const trabajosPorSemana = {};
        for (const trabajo of data) {
            if (!trabajosPorSemana[trabajo.semana]) trabajosPorSemana[trabajo.semana] = [];
            trabajosPorSemana[trabajo.semana].push(trabajo);
        }

        for (let i = 1; i <= 16; i++) {
            if (trabajosPorSemana[i]) {
                const semanaDiv = document.createElement('div');
                semanaDiv.className = 'semana-grupo';
                
                const semanaTitulo = document.createElement('h3');
                semanaTitulo.textContent = `Semana ${i}`;
                semanaDiv.appendChild(semanaTitulo);

                trabajosPorSemana[i].forEach(trabajo => {
                    const trabajoCard = document.createElement('div');
                    trabajoCard.className = 'trabajo-card';

                    trabajoCard.innerHTML = `
                        <h4>${trabajo.titulo}</h4>
                        <p>${trabajo.descripcion}</p>
                        <div class="botones-contenedor">
                            <a href="${trabajo.url_descarga}" class="btn btn-descargar" target="_blank" download>Descargar</a>
                            <button class="btn btn-ver" data-url="${trabajo.url_descarga}" data-titulo="${trabajo.titulo}">Ver</button>
                        </div>
                    `;
                    semanaDiv.appendChild(trabajoCard);
                });

                contenedorSemanas.appendChild(semanaDiv);
            }
        }
    }

    if (modal) {
        contenedorSemanas.addEventListener('click', (e) => {
            if (e.target.classList.contains('btn-ver')) {
                const fileUrl = e.target.dataset.url;
                const fileTitle = e.target.dataset.titulo;

                if (!fileUrl) {
                    alert('No hay un archivo para visualizar.');
                    return;
                }
                
                modalTitle.textContent = `Vista Previa: ${fileTitle}`;
                const isDirectlyViewable = fileUrl.toLowerCase().endsWith('.pdf') || fileUrl.toLowerCase().endsWith('.png') || fileUrl.toLowerCase().endsWith('.jpg');

                if (isDirectlyViewable) {
                    iframe.src = fileUrl;
                } else {
                    const encodedUrl = encodeURIComponent(fileUrl);
                    iframe.src = `https://view.officeapps.live.com/op/embed.aspx?src=${encodedUrl}`;
                }
                
                // CORRECCIÓN: Usamos la clase .visible para mostrar
                modal.classList.add('visible'); 
            }
        });

        const closeModal = () => {
            // CORRECCIÓN: Usamos la clase .visible para ocultar
            modal.classList.remove('visible'); 
            iframe.src = 'about:blank';
        };

        closeButton.addEventListener('click', closeModal);
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                closeModal();
            }
        });
    }

    cargarTrabajos();
});