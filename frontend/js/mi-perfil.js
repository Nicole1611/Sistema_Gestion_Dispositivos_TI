const formulario = document.getElementById("perfil");
const telefono = document.getElementById("telefono");
const guardar = document.getElementById("guardar");
const cancelar = document.getElementById("cancelar");
const mensaje = document.getElementById("mensaje");

let telefonoOriginal = "";
let guardando = false;

function actualizarBotones() {
    const cambio = telefono.value.trim() !== telefonoOriginal;

    guardar.disabled = guardando || !cambio || !telefono.validity.valid;
    cancelar.disabled = guardando || telefono.value === telefonoOriginal;
    telefono.readOnly = guardando;
}

async function solicitarPerfil(opciones = {}) {
    const token = sessionStorage.getItem("token");

    if (!token) {
        window.location.replace("../index.html");
        throw new Error("Inicia sesión para ver tu perfil.");
    }

    const respuesta = await fetch("/api/mi-perfil", {
        ...opciones,
        headers: {
            Authorization: `Bearer ${token}`,
            ...(opciones.body ? { "Content-Type": "application/json" } : {})
        }
    });

    const datos = await respuesta.json();

    if (respuesta.status === 401) {
        window.location.replace("../index.html");
    }

    if (datos.debe_cambiar_contrasena) {
        window.location.replace("auth/cambiar-contrasena.html");
    }

    if (!respuesta.ok) {
        throw new Error(datos.mensaje || "No se pudo consultar el perfil.");
    }

    return datos;
}

async function cargarPerfil() {
    mensaje.textContent = "Cargando perfil…";

    try {
        const perfil = await solicitarPerfil();

        for (const elemento of formulario.querySelectorAll("[data-campo]")) {
            elemento.textContent = perfil[elemento.dataset.campo] ?? "";
        }

        telefonoOriginal = perfil.telefono ?? "";
        telefono.value = telefonoOriginal;
        actualizarBotones();

        formulario.hidden = false;
        mensaje.textContent = "";
    } catch (error) {
        mensaje.textContent = error.message;
    }
}

telefono.addEventListener("input", () => {
    mensaje.textContent = "";
    actualizarBotones();
});

cancelar.addEventListener("click", () => {
    telefono.value = telefonoOriginal;
    mensaje.textContent = "Edición cancelada.";
    actualizarBotones();
});

formulario.addEventListener("submit", async (evento) => {
    evento.preventDefault();

    const nuevoTelefono = telefono.value.trim();
    if (guardando || nuevoTelefono === telefonoOriginal) return;
    if (!formulario.reportValidity()) return;

    guardando = true;
    actualizarBotones();
    mensaje.textContent = "Guardando…";

    try {
        const resultado = await solicitarPerfil({
            method: "PATCH",
            body: JSON.stringify({ telefono: nuevoTelefono })
        });

        telefonoOriginal = resultado.telefono ?? "";
        telefono.value = telefonoOriginal;
        mensaje.textContent = resultado.mensaje;
    } catch (error) {
        mensaje.textContent = error.message;
    } finally {
        guardando = false;
        actualizarBotones();
    }
});

cargarPerfil();