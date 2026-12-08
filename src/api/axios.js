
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
    // Producción utiliza VITE_API_BASE_URL (/api).
    // Desarrollo conserva la conexión local con Laravel.
    baseURL: import.meta.env.VITE_API_BASE_URL ||
        (import.meta.env.DEV
            ? 'http://127.0.0.1:8000/api'
            : '/api'),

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

api.interceptors.request.use(

    (config) => {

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

    },

    (error) => Promise.reject(error)

);


// ============================================================
// 4. EXPORTAR INSTANCIA
// ============================================================

// Esta instancia se utiliza en los componentes y servicios
// del frontend para comunicarse con el backend.

export default api;
