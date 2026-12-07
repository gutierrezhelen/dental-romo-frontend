
import {
    BrowserRouter,
    Routes,
    Route,
    Navigate,
    Outlet
} from 'react-router-dom';

import { AuthProvider, useAuth } from './context/AuthContext';

import Login from './modules/auth/pages/LoginGeneral';
import LoginGeneral from './modules/auth/pages/LoginGeneral';
import OlvideContrasena from './modules/auth/pages/OlvideContrasena';
import RestablecerContrasena from './modules/auth/pages/RestablecerContrasena';

import ClientDashboard from './modules/client/ClientDashboard';
import AgendarCita from './modules/client/AgendarCita';
import HistorialConsultas from './modules/client/HistorialConsultas';

import Navbar from './Components/Navbar';

import LayoutDoctora from './modules/doctora/components/LayoutDoctora';
import LayoutSecretaria from './modules/secretaria/components/LayoutSecretaria';

// ======================================================
// MÓDULOS DE LA DOCTORA
// ======================================================

import InicioDoctora from './modules/doctora/pages/InicioDoctora';
import CitasDoctora from './modules/doctora/pages/CitasDoctora';
import PacientesDoctora from './modules/doctora/pages/PacientesDoctora';
import ExpedientePaciente from './modules/doctora/pages/ExpedientePaciente';
import TratamientosDoctora from './modules/doctora/pages/TratamientosDoctora';
import PagosDoctora from './modules/doctora/pages/PagosDoctora';
import InventarioDoctora from './modules/doctora/pages/InventarioDoctora';
import UsuariosDoctora from './modules/doctora/pages/UsuariosDoctora';
import NotificacionesDoctora from './modules/doctora/pages/NotificacionesDoctora';
import PerfilDoctora from './modules/doctora/pages/PerfilDoctora';
import PaginaWebDoctora from './modules/doctora/pages/PaginaWebDoctora';

// ======================================================
// MÓDULOS DE SECRETARÍA
// ======================================================

import InicioSecretaria from './modules/secretaria/pages/InicioSecretaria';
import PacientesSecretaria from './modules/secretaria/pages/PacientesSecretaria';
import ExpedientePacienteSecretaria from './modules/secretaria/pages/ExpedientePacienteSecretaria';
import CitasSecretaria from './modules/secretaria/pages/CitasSecretaria';
import TratamientosSecretaria from './modules/secretaria/pages/TratamientosSecretaria';
import InventarioSecretaria from './modules/secretaria/pages/InventarioSecretaria';
import PerfilSecretaria from './modules/secretaria/pages/PerfilSecretaria';


// ======================================================
// PROTECCIÓN DE RUTAS DEL PACIENTE
// ======================================================

function PrivateLayout() {

    const { user, loading } = useAuth();

    if (loading) {
        return null;
    }

    if (!user || !localStorage.getItem('token')) {
        return <Navigate to="/" replace />;
    }

    // Solamente los pacientes pueden entrar aquí.
    if (Number(user.id_rol) !== 3) {

        if (Number(user.id_rol) === 1) {
            return <Navigate to="/doctora" replace />;
        }

        if (Number(user.id_rol) === 2) {
            return <Navigate to="/secretaria" replace />;
        }

        return <Navigate to="/" replace />;
    }

    return (
        <div className="min-h-screen bg-slate-50">
            <Navbar />
            <Outlet />
        </div>
    );
}


// ======================================================
// PROTECCIÓN DE RUTAS DE LA DENTISTA
// ======================================================

function PrivateDoctorLayout() {

    const { user, loading } = useAuth();

    if (loading) {
        return null;
    }

    if (!user || !localStorage.getItem('token')) {
        return <Navigate to="/" replace />;
    }

    // Solamente la dentista puede entrar aquí.
    if (Number(user.id_rol) !== 1) {

        if (Number(user.id_rol) === 2) {
            return <Navigate to="/secretaria" replace />;
        }

        if (Number(user.id_rol) === 3) {
            return <Navigate to="/cliente" replace />;
        }

        return <Navigate to="/" replace />;
    }

    return (
        <LayoutDoctora>
            <Outlet />
        </LayoutDoctora>
    );
}


// ======================================================
// PROTECCIÓN DE RUTAS DE SECRETARÍA
// ======================================================

function PrivateSecretaryLayout() {

    const { user, loading } = useAuth();

    if (loading) {
        return null;
    }

    if (!user || !localStorage.getItem('token')) {
        return <Navigate to="/" replace />;
    }

    // Solamente Secretaría puede entrar aquí.
    if (Number(user.id_rol) !== 2) {

        if (Number(user.id_rol) === 1) {
            return <Navigate to="/doctora" replace />;
        }

        if (Number(user.id_rol) === 3) {
            return <Navigate to="/cliente" replace />;
        }

        return <Navigate to="/" replace />;
    }

    // Secretaría utiliza su propio diseño independiente.
    return <LayoutSecretaria />;
}


// ======================================================
// APLICACIÓN PRINCIPAL
// ======================================================

export default function App() {

    return (
        <AuthProvider>

            <BrowserRouter>

                <Routes>

                    {/* ================================== */}
                    {/* PÁGINAS PÚBLICAS */}
                    {/* ================================== */}

                    <Route
                        path="/"
                        element={<Login />}
                    />

                    <Route
                        path="/login"
                        element={<Login />}
                    />

                    <Route
                        path="/general"
                        element={<LoginGeneral />}
                    />

                    {/* ================================== */}
                    {/* RECUPERACIÓN DE CONTRASEÑA */}
                    {/* ================================== */}

                    <Route
                        path="/olvide-contrasena"
                        element={<OlvideContrasena />}
                    />

                    <Route
                        path="/restablecer-contrasena"
                        element={<RestablecerContrasena />}
                    />


                    {/* ================================== */}
                    {/* RUTAS PRIVADAS DEL PACIENTE */}
                    {/* ================================== */}

                    <Route element={<PrivateLayout />}>

                        <Route
                            path="/cliente"
                            element={<ClientDashboard />}
                        />

                        <Route
                            path="/cliente/agendar"
                            element={<AgendarCita />}
                        />

                        <Route
                            path="/cliente/historial"
                            element={<HistorialConsultas />}
                        />

                    </Route>


                    {/* ================================== */}
                    {/* RUTAS PRIVADAS DE LA DENTISTA */}
                    {/* ================================== */}

                    <Route
                        path="/doctora"
                        element={<PrivateDoctorLayout />}
                    >

                        {/* INICIO DE LA DOCTORA */}

                        <Route
                            index
                            element={<InicioDoctora />}
                        />

                        {/* CITAS */}

                        <Route
                            path="citas"
                            element={<CitasDoctora />}
                        />

                        {/* PACIENTES */}

                        <Route
                            path="pacientes"
                            element={<PacientesDoctora />}
                        />

                        {/* EXPEDIENTE DEL PACIENTE */}

                        <Route
                            path="pacientes/:id/expediente"
                            element={<ExpedientePaciente />}
                        />

                        {/* TRATAMIENTOS */}

                        <Route
                            path="tratamientos"
                            element={<TratamientosDoctora />}
                        />

                        {/* PAGOS */}

                        <Route
                            path="pagos"
                            element={<PagosDoctora />}
                        />

                        {/* INVENTARIO */}

                        <Route
                            path="inventario"
                            element={<InventarioDoctora />}
                        />

                        {/* USUARIOS */}

                        <Route
                            path="usuarios"
                            element={<UsuariosDoctora />}
                        />

                        {/* NOTIFICACIONES */}

                        <Route
                            path="notificaciones"
                            element={<NotificacionesDoctora />}
                        />

                        {/* ADMINISTRACIÓN DE PÁGINA WEB */}

                        <Route
                            path="pagina-web"
                            element={<PaginaWebDoctora />}
                        />

                        {/* PERFIL */}

                        <Route
                            path="perfil"
                            element={<PerfilDoctora />}
                        />

                    </Route>


                    {/* ================================== */}
                    {/* RUTAS PRIVADAS DE SECRETARÍA */}
                    {/* ================================== */}

                    <Route
                        path="/secretaria"
                        element={<PrivateSecretaryLayout />}
                    >

                        {/* INICIO DE SECRETARÍA */}

                        <Route
                            index
                            element={<InicioSecretaria />}
                        />

                        {/* PACIENTES */}

                        <Route
                            path="pacientes"
                            element={<PacientesSecretaria />}
                        />

                        {/* EXPEDIENTE DEL PACIENTE */}

                        <Route
                            path="pacientes/:id/expediente"
                            element={<ExpedientePacienteSecretaria />}
                        />

                        {/* CITAS */}

                        <Route
                            path="citas"
                            element={<CitasSecretaria />}
                        />

                        {/* TRATAMIENTOS */}

                        <Route
                            path="tratamientos"
                            element={<TratamientosSecretaria />}
                        />

                        {/* INVENTARIO */}

                        <Route
                            path="inventario"
                            element={<InventarioSecretaria />}
                        />

                        {/* PERFIL DE SECRETARÍA */}

                        <Route
                            path="perfil"
                            element={<PerfilSecretaria />}
                        />

                    </Route>


                    {/* ================================== */}
                    {/* RUTAS NO ENCONTRADAS */}
                    {/* ================================== */}

                    <Route
                        path="*"
                        element={<Navigate to="/" replace />}
                    />

                </Routes>

            </BrowserRouter>

        </AuthProvider>
    );
}
