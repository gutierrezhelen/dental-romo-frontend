
/* ============================================================
   DENTAL ROMO
   Archivo: axios.js
   Función: Configuración central de las solicitudes HTTP
   ============================================================ */

// ============================================================
// 1. IMPORTAR AXIOS
// ============================================================

import axios from 'axios';


// ============================================================
// 2. CREAR INSTANCIA DE AXIOS
// ============================================================

// Configuración general de conexión con Laravel.

const api = axios.create({

    // Dirección base de la API.
    baseURL: 'http://127.0.0.1:8000/api',

    // Encabezados generales.
    headers: {
        // Indica que esperamos respuestas en formato JSON.
        Accept: 'application/json',
    },

    // IMPORTANTE:
    // No establecemos Content-Type globalmente.
    // Axios lo establecerá automáticamente cuando enviemos JSON.
    // Para FormData, el navegador establecerá multipart/form-data
    // incluyendo el boundary necesario para enviar archivos.
});


// ============================================================
// 3. INTERCEPTOR DE SOLICITUDES
// ============================================================

// Este interceptor se ejecuta antes de cada solicitud.
// Permite agregar automáticamente el token de autenticación.

api.interceptors.request.use((config) => {

    // --------------------------------------------------------
    // 3.1 OBTENER TOKEN DE LOCALSTORAGE
    // --------------------------------------------------------

    const token = localStorage.getItem('token');


    // --------------------------------------------------------
    // 3.2 AGREGAR TOKEN DE AUTENTICACIÓN
    // --------------------------------------------------------

    // Si existe un token, lo enviamos a Laravel.
    // Esto permite acceder a las rutas protegidas.

    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }


    // --------------------------------------------------------
    // 3.3 CONTINUAR CON LA SOLICITUD
    // --------------------------------------------------------

    return config;

});


// ============================================================
// 4. EXPORTAR INSTANCIA
// ============================================================

// Esta instancia se utiliza en los componentes y servicios
// del frontend para comunicarse con el backend.

export default api;
