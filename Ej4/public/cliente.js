const elemento = id => document.getElementById(id);
let sesion = JSON.parse(sessionStorage.getItem('concurso-sesion') || 'null');
let partida = Number(sessionStorage.getItem('concurso-partida')) || null;
let socket;
let reloj;
let esperando = false;

// Esto hace que los avisos y errores aparezcan en un modal.
function aviso(texto, error = false, titulo = error ? 'Error' : 'Aviso') {
    const modal = elemento('modal-aviso');
    if (!texto) {
        if (modal.open) modal.close();
        return;
    }

    elemento('titulo-aviso').textContent = titulo;
    elemento('aviso').textContent = texto;
    modal.dataset.error = error;
    if (!modal.open) modal.showModal();
}

async function api(ruta, metodo = 'GET', datos) {
    const headers = {};
    if (sesion) headers['x-token'] = sesion.token;
    if (datos !== undefined) headers['Content-Type'] = 'application/json';
    const respuesta = await fetch('/api' + ruta, {method: metodo, headers, body: JSON.stringify(datos)});
    const resultado = await respuesta.json();
    if (!respuesta.ok) throw new Error(resultado.msg || resultado.errors?.[0]?.msg || 'No se ha podido completar la petición.');
    return resultado;
}

async function ejecutar(accion) {
    if (esperando) return;
    esperando = true;
    aviso('');
    try { await accion(); } catch (error) { aviso(error.message, true); } finally { esperando = false; }
}

function mostrarSesion() {
    elemento('acceso').hidden = Boolean(sesion);
    elemento('juego').hidden = !sesion;
    elemento('salir').hidden = !sesion;
    elemento('estadisticas').hidden = !sesion;
    elemento('admin').hidden = sesion?.usu[0].rol !== 'administrador';
}

function cambiarPartida(id) {
    partida = id;
    if (id) sessionStorage.setItem('concurso-partida', id);
    else sessionStorage.removeItem('concurso-partida');
    elemento('inicio').hidden = Boolean(id);
    elemento('finalizar').hidden = !id;
    elemento('ronda').hidden = !id;
}

function marcador(datos) {
    elemento('marcador').textContent = `Puntos: ${datos.puntuacion} · Premio: ${datos.premio_acumulado} €`;
}

async function verPregunta() {
    const pregunta = await api(`/partidas/${partida}/pregunta`);
    elemento('enunciado').textContent = pregunta.enunciado;
    elemento('detalle').textContent = `${pregunta.categoria} · Nivel ${pregunta.dificultad}`;
    elemento('opciones').replaceChildren();
    for (const opcion of pregunta.opciones) {
        const boton = document.createElement('button');
        boton.textContent = `${opcion.letra}. ${opcion.texto}`;
        boton.onclick = () => ejecutar(async () => {
            const resultado = await api(`/partidas/${partida}/respuesta`, 'POST', {
                id_pregunta: pregunta.id, respuesta: opcion.letra
            });
            elemento('resultado-comodin').textContent = '';
            if (!resultado.segunda_oportunidad) marcador(resultado);
            if (resultado.estado === 'finalizada') {
                cambiarPartida(null);
                if (resultado.acertada) {
                    aviso('¡Has superado el último nivel!');
                } else {
                    aviso('La partida ha finalizado.', true, 'Respuesta incorrecta');
                }
                return;
            }
            if (resultado.segunda_oportunidad) {
                aviso('Puedes volver a intentarlo.', true, 'Respuesta incorrecta');
                await verPregunta();
                return;
            }
            await verPregunta();
            aviso('¡Correcto!');
        });
        elemento('opciones').append(boton);
    }
}

function conectarChat() {
    socket = io({auth: {token: sesion.token}, transports: ['websocket']});
    socket.on('llamada-iniciada', ({pregunta, limite}) => {
        clearInterval(reloj);
        elemento('chat').hidden = false;
        elemento('pregunta-chat').textContent = pregunta;
        elemento('mensajes').replaceChildren();
        elemento('mensaje').hidden = false;
        const contar = () => {
            const segundos = Math.max(0, Math.ceil((limite - Date.now()) / 1000));
            elemento('tiempo').textContent = `${segundos} s`;
            if (!segundos) cerrarChat();
        };
        reloj = setInterval(contar, 250);
        contar();
    });
    socket.on('mensaje-llamada', ({de, texto}) => {
        const mensaje = document.createElement('li');
        mensaje.textContent = `${de}: ${texto}`;
        elemento('mensajes').append(mensaje);
    });
    socket.on('llamada-finalizada', cerrarChat);
    socket.on('disconnect', cerrarChat);
}

function cerrarChat() {
    clearInterval(reloj);
    elemento('tiempo').textContent = 'finalizada';
    elemento('mensaje').hidden = true;
}

async function enviarSocket(evento, datos) {
    if (!socket?.connected) throw new Error('El chat no está conectado.');
    const resultado = await socket.timeout(8000).emitWithAck(evento, datos);
    if (!resultado.ok) throw new Error(resultado.msg);
}

elemento('login').onsubmit = evento => {
    evento.preventDefault();
    const form = evento.currentTarget;
    ejecutar(async () => {
        const boton = evento.submitter;
        const datos = Object.fromEntries(new FormData(form));
        if (boton?.name === 'registrar') await api('/auth/registro', 'POST', datos);
        iniciarSesion(await api('/auth/login', 'POST', datos));
        form.reset();
    });
};

// Esto hace visible el juego al entrar con DNI o con Google.
function iniciarSesion(datos) {
    sesion = datos;
    sessionStorage.setItem('concurso-sesion', JSON.stringify(sesion));
    mostrarSesion();
    conectarChat();
}

// Esto hace aparecer el botón de Google si está configurado.
async function prepararGoogle() {
    const {clientId} = await api('/auth/google/config');
    if (!clientId) return;

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.onload = () => {
        google.accounts.id.initialize({
            client_id: clientId,
            callback: respuesta => ejecutar(async () => {
                if (sesion) return;
                iniciarSesion(await api('/auth/google', 'POST', {id_token: respuesta.credential}));
            })
        });
        google.accounts.id.renderButton(elemento('boton-google'), {theme: 'outline', text: 'continue_with'});
    };
    script.onerror = () => aviso('No se ha podido cargar el acceso con Google.', true);
    document.head.append(script);
}

prepararGoogle().catch(error => aviso(error.message, true));

elemento('salir').onclick = () => {
    socket?.disconnect();
    sesion = null;
    sessionStorage.removeItem('concurso-sesion');
    cambiarPartida(null);
    elemento('chat').hidden = true;
    elemento('marcador').textContent = '';
    elemento('resultados').replaceChildren();
    mostrarSesion();
    aviso('');
};

elemento('inicio').onsubmit = evento => {
    evento.preventDefault();
    const form = evento.currentTarget;
    ejecutar(async () => {
        const datos = {concursante: form.elements.concursante.value};
        const nueva = await api('/partidas', 'POST', datos);
        cambiarPartida(nueva.insertId);
        elemento('resultado-comodin').textContent = '';
        marcador({puntuacion: 0, premio_acumulado: 0});
        form.reset();
        await verPregunta();
    });
};

elemento('finalizar').onclick = () => ejecutar(async () => {
    marcador(await api(`/partidas/${partida}/finalizar`, 'POST'));
    cambiarPartida(null);
    aviso('Partida finalizada.');
});

for (const boton of document.querySelectorAll('[data-comodin]')) {
    boton.onclick = () => ejecutar(async () => {
        const tipo = boton.dataset.comodin;
        const resultado = await api(`/partidas/${partida}/comodines/${tipo}`, 'POST');
        if (tipo === '50-50') {
            await verPregunta();
            elemento('resultado-comodin').textContent = 'Se han eliminado dos respuestas.';
        } else if (tipo === 'publico') {
            elemento('resultado-comodin').textContent = resultado.porcentajes
                .map(opcion => `${opcion.letra}: ${opcion.porcentaje} %`).join(' · ');
        } else {
            elemento('resultado-comodin').textContent = 'Segunda oportunidad activada.';
        }
    });
}

elemento('llamar').onclick = () => ejecutar(() => enviarSocket('solicitar-llamada', partida));
elemento('mensaje').onsubmit = evento => {
    evento.preventDefault();
    const form = evento.currentTarget;
    ejecutar(async () => {
        const texto = form.elements.texto.value;
        await enviarSocket('mensaje-llamada', texto);
        form.reset();
    });
};

elemento('pregunta').onsubmit = evento => {
    evento.preventDefault();
    const form = evento.currentTarget;
    ejecutar(async () => {
        const datos = Object.fromEntries(new FormData(form));
        datos.dificultad = Number(datos.dificultad);
        await api('/preguntas', 'POST', datos);
        form.reset();
        aviso('Pregunta guardada.');
    });
};

function mostrarResultados(resumen, filas) {
    const parrafo = document.createElement('p');
    parrafo.textContent = resumen;
    const lista = document.createElement('ol');
    for (const fila of filas) {
        const li = document.createElement('li');
        li.textContent = fila;
        lista.append(li);
    }
    elemento('resultados').replaceChildren(parrafo, lista);
}

elemento('ranking').onclick = () => ejecutar(async () => {
    const [ranking, premios] = await Promise.all([api('/ranking/usuarios'), api('/premios')]);
    mostrarResultados(`Premios acumulados: ${premios.total} €`, ranking.map(fila =>
        `${fila.concursante}: ${fila.premio_acumulado} € · ${fila.puntuacion} puntos`
    ));
});

elemento('estadisticas').onclick = () => ejecutar(async () => {
    const datos = await api('/estadisticas');
    mostrarResultados(
        `${datos.partidas} partidas terminadas · ${datos.aciertos}/${datos.respondidas} aciertos (${datos.porcentaje_acierto} %) · ${datos.premio_acumulado} €`,
        datos.preguntas_falladas.map(pregunta => `Fallada: ${pregunta.enunciado}`)
    );
});

mostrarSesion();
if (sesion) {
    conectarChat();
    if (partida) ejecutar(async () => {
        const [guardada] = await api(`/partidas/${partida}`);
        marcador(guardada);
        cambiarPartida(guardada.estado === 'en_curso' ? partida : null);
        if (partida) await verPregunta();
    });
}
