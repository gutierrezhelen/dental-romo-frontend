import { useEffect, useMemo, useState } from 'react';

import {
    Users,
    UserRoundCog,
    Plus,
    Search,
    Filter,
    LoaderCircle,
    Pencil
} from 'lucide-react';

import api from '../../../api/axios';

import '../styles/UsuariosDoctora.css';
import '../styles/Paginador.css';

import ModalNuevoUsuario from '../components/ModalNuevoUsuario';
import ModalNuevoPersonalMedico from '../components/ModalNuevoPersonalMedico';
import Paginador from '../components/Paginador';
import AlertaDentalRomo from '../components/AlertaDentalRomo';

const POR_PAGINA = 7;

const normalizar = texto =>
    String(texto ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();

/* ============================================================
   FORMATEAR HORARIOS A AM / PM
============================================================ */

const formatearHora = valor => {
    const horaTexto = String(valor ?? '').trim();

    const coincidencia = horaTexto.match(
        /^(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)?$/i
    );

    if (!coincidencia) {
        return horaTexto;
    }

    let hora = Number(coincidencia[1]);
    const minutos = coincidencia[2];
    const periodoExistente = coincidencia[3]?.toUpperCase();

    if (Number(minutos) > 59) {
        return horaTexto;
    }

    let periodo;

    if (periodoExistente) {
        if (hora < 1 || hora > 12) {
            return horaTexto;
        }

        periodo = periodoExistente;
    } else {
        if (hora < 0 || hora > 23) {
            return horaTexto;
        }

        periodo = hora >= 12 ? 'PM' : 'AM';
        hora = hora % 12 || 12;
    }

    return `${String(hora).padStart(2, '0')}:${minutos} ${periodo}`;
};

const formatearHorario = horario => {
    if (!horario || !String(horario).trim()) {
        return '—';
    }

    const texto = String(horario).trim();

    const partes = texto.split(
        /\s*(?:-|–|—|\ba\b|\bhasta\b)\s*/i
    );

    if (partes.length === 2) {
        const inicio = formatearHora(partes[0]);
        const fin = formatearHora(partes[1]);

        return `${inicio} - ${fin}`;
    }

    return formatearHora(texto);
};

/* ============================================================
   COMPONENTE PRINCIPAL
============================================================ */

const UsuariosDoctora = () => {

    const [seccionActiva, setSeccionActiva] = useState('usuarios');

    const [modalUsuarioAbierto, setModalUsuarioAbierto] = useState(false);
    const [modalPersonalMedicoAbierto, setModalPersonalMedicoAbierto] =
        useState(false);

    const [usuarioEditar, setUsuarioEditar] = useState(null);
    const [personalEditar, setPersonalEditar] = useState(null);

    const [usuarios, setUsuarios] = useState([]);
    const [personal, setPersonal] = useState([]);

    const [roles, setRoles] = useState([]);
    const [estatus, setEstatus] = useState([]);

    const [busqueda, setBusqueda] = useState('');
    const [filtroRol, setFiltroRol] = useState('');
    const [filtroEstado, setFiltroEstado] = useState('');

    const [paginaActual, setPaginaActual] = useState(1);
    const [cargando, setCargando] = useState(true);

    const [alerta, setAlerta] = useState(null);

    /* ========================================================
       CARGAR INFORMACIÓN
    ======================================================== */

    const cargarDatos = async (mostrarCarga = true) => {

        if (mostrarCarga) {
            setCargando(true);
        }

        try {

            const [
                usuariosRes,
                personalRes,
                opcionesRes
            ] = await Promise.all([
                api.get('/doctora/usuarios'),
                api.get('/doctora/personal-medico'),
                api.get('/doctora/usuarios/opciones')
            ]);

            setUsuarios(
                Array.isArray(usuariosRes.data)
                    ? usuariosRes.data
                    : []
            );

            setPersonal(
                Array.isArray(personalRes.data)
                    ? personalRes.data
                    : []
            );

            setRoles(opcionesRes.data.roles || []);
            setEstatus(opcionesRes.data.estatus || []);

        } catch (error) {

            setAlerta({
                tipo: 'error',
                titulo: 'Error al cargar la información',
                mensaje:
                    error.response?.data?.message ||
                    'No fue posible consultar usuarios y personal médico.'
            });

        } finally {

            if (mostrarCarga) {
                setCargando(false);
            }

        }
    };

    useEffect(() => {
        cargarDatos();
    }, []);

    /* ========================================================
       REINICIAR FILTROS AL CAMBIAR DE PESTAÑA
    ======================================================== */

    useEffect(() => {

        setPaginaActual(1);
        setBusqueda('');
        setFiltroRol('');
        setFiltroEstado('');

    }, [seccionActiva]);

    /* ========================================================
       ABRIR MODALES DE EDICIÓN
    ======================================================== */

    const abrirEditarUsuario = usuario => {

        setUsuarioEditar(usuario);
        setModalUsuarioAbierto(true);

    };

    const abrirEditarPersonal = persona => {

        setPersonalEditar(persona);
        setModalPersonalMedicoAbierto(true);

    };

    const cerrarModalUsuario = () => {

        setModalUsuarioAbierto(false);
        setUsuarioEditar(null);

    };

    const cerrarModalPersonal = () => {

        setModalPersonalMedicoAbierto(false);
        setPersonalEditar(null);

    };

    /* ========================================================
       FILTRAR REGISTROS
    ======================================================== */

    const registrosFiltrados = useMemo(() => {

        const esUsuario = seccionActiva === 'usuarios';

        const lista = esUsuario ? usuarios : personal;

        return lista.filter(item => {

            const texto = esUsuario
                ? [
                    item.nombre_usuario,
                    item.nombre,
                    item.apellidos,
                    item.correo,
                    item.nombre_rol
                ].join(' ')
                : [
                    item.nombre,
                    item.apellidos,
                    item.cedula_profesional,
                    item.especialidad,
                    item.horario_atencion
                ].join(' ');

            const coincideBusqueda =
                normalizar(texto).includes(normalizar(busqueda));

            const coincideRol =
                !esUsuario ||
                !filtroRol ||
                String(item.id_rol) === String(filtroRol);

            const coincideEstado =
                !filtroEstado ||
                String(item.id_estatus) === String(filtroEstado);

            return (
                coincideBusqueda &&
                coincideRol &&
                coincideEstado
            );

        });

    }, [
        usuarios,
        personal,
        seccionActiva,
        busqueda,
        filtroRol,
        filtroEstado
    ]);

    /* ========================================================
       PAGINACIÓN
    ======================================================== */

    const totalPaginas = Math.max(
        1,
        Math.ceil(registrosFiltrados.length / POR_PAGINA)
    );

    const registrosPagina = registrosFiltrados.slice(
        (paginaActual - 1) * POR_PAGINA,
        paginaActual * POR_PAGINA
    );

    const cambiarPagina = pagina => {

        setPaginaActual(
            Math.min(
                Math.max(1, pagina),
                totalPaginas
            )
        );

    };

    /* ========================================================
       ACTUALIZAR DESPUÉS DE GUARDAR
    ======================================================== */

    const guardado = async mensaje => {

        cerrarModalUsuario();
        cerrarModalPersonal();

        await cargarDatos(false);

        setAlerta({
            tipo: 'success',
            titulo: 'Registro exitoso',
            mensaje
        });

    };

    /* ========================================================
       INTERFAZ
    ======================================================== */

    return (

        <div className="usuarios-doctora">

            <main className="usuarios-content">

                {/* ENCABEZADO */}

                <header className="usuarios-header">

                    <div className="usuarios-header-texto">

                        <h1>Usuarios</h1>

                        <p className="usuarios-description">
                            Administración de usuarios y personal del sistema.
                        </p>

                    </div>

                </header>

                {/* PESTAÑAS */}

                <section className="usuarios-tabs">

                    <button
                        type="button"
                        className={`usuarios-tab ${
                            seccionActiva === 'usuarios' ? 'active' : ''
                        }`}
                        onClick={() => setSeccionActiva('usuarios')}
                    >
                        <Users size={19} />
                        <span>Usuarios</span>
                    </button>

                    <button
                        type="button"
                        className={`usuarios-tab ${
                            seccionActiva === 'personal' ? 'active' : ''
                        }`}
                        onClick={() => setSeccionActiva('personal')}
                    >
                        <UserRoundCog size={19} />
                        <span>Personal médico</span>
                    </button>

                </section>

                {/* =================================================
                    SECCIÓN USUARIOS
                ================================================= */}

                {seccionActiva === 'usuarios' && (

                    <section className="usuarios-panel">

                        <div className="usuarios-panel-header">

                            <div>

                                <h2>Usuarios</h2>

                                <p>
                                    Consulta las cuentas que tienen acceso al sistema.
                                </p>

                            </div>

                            <button
                                type="button"
                                className="new-user-button"
                                onClick={() => {
                                    setUsuarioEditar(null);
                                    setModalUsuarioAbierto(true);
                                }}
                            >
                                <Plus size={18} />
                                <span>Nuevo usuario</span>
                            </button>

                        </div>

                        {/* BUSCADOR Y FILTROS */}

                        <div className="usuarios-toolbar">

                            <div className="user-search-box">

                                <Search size={19} />

                                <input
                                    type="text"
                                    placeholder="Buscar usuario..."
                                    value={busqueda}
                                    onChange={e => {
                                        setBusqueda(e.target.value);
                                        setPaginaActual(1);
                                    }}
                                />

                            </div>

                            <div className="user-filter-box">

                                <Filter size={18} />

                                <select
                                    value={filtroRol}
                                    onChange={e => {
                                        setFiltroRol(e.target.value);
                                        setPaginaActual(1);
                                    }}
                                >

                                    <option value="">
                                        Todos los roles
                                    </option>

                                    {roles.map(rol => (

                                        <option
                                            key={rol.id}
                                            value={rol.id}
                                        >
                                            {rol.label}
                                        </option>

                                    ))}

                                </select>

                            </div>

                            <div className="user-filter-box">

                                <Filter size={18} />

                                <select
                                    value={filtroEstado}
                                    onChange={e => {
                                        setFiltroEstado(e.target.value);
                                        setPaginaActual(1);
                                    }}
                                >

                                    <option value="">
                                        Todos los estados
                                    </option>

                                    {estatus.map(estado => (

                                        <option
                                            key={estado.id}
                                            value={estado.id}
                                        >
                                            {estado.label}
                                        </option>

                                    ))}

                                </select>

                            </div>

                        </div>

                        {/* TABLA */}

                        <div className="users-table-container">

                            <table className="users-table">

                                <thead>

                                    <tr>
                                        <th>Usuario</th>
                                        <th>Nombre</th>
                                        <th>Correo</th>
                                        <th>Rol</th>
                                        <th>Estado</th>
                                        <th className="acciones-header">
                                            Acciones
                                        </th>
                                    </tr>

                                </thead>

                                <tbody>

                                    {cargando ? (

                                        <tr>

                                            <td
                                                colSpan={6}
                                                className="empty-users-table"
                                            >

                                                <div className="empty-users-content">

                                                    <LoaderCircle
                                                        size={30}
                                                        className="loading-icon"
                                                    />

                                                    <p>
                                                        Cargando usuarios...
                                                    </p>

                                                </div>

                                            </td>

                                        </tr>

                                    ) : registrosPagina.length > 0 ? (

                                        registrosPagina.map(usuario => (

                                            <tr key={usuario.id_usuario}>

                                                <td>
                                                    {usuario.nombre_usuario || '—'}
                                                </td>

                                                <td>
                                                    {`${usuario.nombre || ''} ${usuario.apellidos || ''}`.trim() || '—'}
                                                </td>

                                                <td>
                                                    {usuario.correo || '—'}
                                                </td>

                                                <td>
                                                    {usuario.nombre_rol || '—'}
                                                </td>

                                                <td>
                                                    {usuario.estado || '—'}
                                                </td>

                                                <td className="acciones-cell">

                                                    <button
                                                        type="button"
                                                        className="action-edit-button"
                                                        title="Editar usuario"
                                                        aria-label={`Editar usuario ${usuario.nombre_usuario || ''}`}
                                                        onClick={() =>
                                                            abrirEditarUsuario(usuario)
                                                        }
                                                    >
                                                        <Pencil size={17} />
                                                    </button>

                                                </td>

                                            </tr>

                                        ))

                                    ) : (

                                        <tr>

                                            <td
                                                colSpan={6}
                                                className="empty-users-table"
                                            >

                                                <div className="empty-users-content">

                                                    <Users size={36} />

                                                    <p>
                                                        No hay usuarios para mostrar
                                                    </p>

                                                    <span>
                                                        Los usuarios registrados aparecerán en este espacio.
                                                    </span>

                                                </div>

                                            </td>

                                        </tr>

                                    )}

                                </tbody>

                            </table>

                        </div>

                        <Paginador
                            paginaActual={paginaActual}
                            totalPaginas={totalPaginas}
                            cambiarPagina={cambiarPagina}
                            activo={
                                !cargando &&
                                registrosFiltrados.length > POR_PAGINA
                            }
                        />

                    </section>

                )}

                {/* =================================================
                    SECCIÓN PERSONAL MÉDICO
                ================================================= */}

                {seccionActiva === 'personal' && (

                    <section className="usuarios-panel">

                        <div className="usuarios-panel-header">

                            <div>

                                <h2>Personal médico</h2>

                                <p>
                                    Consulta la información profesional del personal médico.
                                </p>

                            </div>

                            <button
                                type="button"
                                className="new-medical-button"
                                onClick={() => {
                                    setPersonalEditar(null);
                                    setModalPersonalMedicoAbierto(true);
                                }}
                            >
                                <Plus size={18} />
                                <span>Registrar personal</span>
                            </button>

                        </div>

                        {/* BUSCADOR Y FILTRO */}

                        <div className="usuarios-toolbar">

                            <div className="user-search-box">

                                <Search size={19} />

                                <input
                                    type="text"
                                    placeholder="Buscar personal..."
                                    value={busqueda}
                                    onChange={e => {
                                        setBusqueda(e.target.value);
                                        setPaginaActual(1);
                                    }}
                                />

                            </div>

                            <div className="user-filter-box">

                                <Filter size={18} />

                                <select
                                    value={filtroEstado}
                                    onChange={e => {
                                        setFiltroEstado(e.target.value);
                                        setPaginaActual(1);
                                    }}
                                >

                                    <option value="">
                                        Todos los estados
                                    </option>

                                    {estatus.map(estado => (

                                        <option
                                            key={estado.id}
                                            value={estado.id}
                                        >
                                            {estado.label}
                                        </option>

                                    ))}

                                </select>

                            </div>

                        </div>

                        {/* TABLA DE PERSONAL */}

                        <div className="users-table-container">

                            <table className="users-table">

                                <thead>

                                    <tr>
                                        <th>Nombre</th>
                                        <th>Cédula profesional</th>
                                        <th>Especialidad</th>
                                        <th>Horario</th>
                                        <th>Estado</th>
                                        <th className="acciones-header">
                                            Acciones
                                        </th>
                                    </tr>

                                </thead>

                                <tbody>

                                    {cargando ? (

                                        <tr>

                                            <td
                                                colSpan={6}
                                                className="empty-users-table"
                                            >

                                                <div className="empty-users-content">

                                                    <LoaderCircle
                                                        size={30}
                                                        className="loading-icon"
                                                    />

                                                    <p>
                                                        Cargando personal médico...
                                                    </p>

                                                </div>

                                            </td>

                                        </tr>

                                    ) : registrosPagina.length > 0 ? (

                                        registrosPagina.map(persona => (

                                            <tr key={persona.id_dentista}>

                                                <td>
                                                    {`${persona.nombre || ''} ${persona.apellidos || ''}`.trim() || '—'}
                                                </td>

                                                <td>
                                                    {persona.cedula_profesional || '—'}
                                                </td>

                                                <td>
                                                    {persona.especialidad || '—'}
                                                </td>

                                                <td>
                                                    {formatearHorario(persona.horario_atencion)}
                                                </td>

                                                <td>
                                                    {persona.estado || '—'}
                                                </td>

                                                <td className="acciones-cell">

                                                    <button
                                                        type="button"
                                                        className="action-edit-button"
                                                        title="Editar personal médico"
                                                        aria-label={`Editar personal médico ${persona.nombre || ''}`}
                                                        onClick={() =>
                                                            abrirEditarPersonal(persona)
                                                        }
                                                    >
                                                        <Pencil size={17} />
                                                    </button>

                                                </td>

                                            </tr>

                                        ))

                                    ) : (

                                        <tr>

                                            <td
                                                colSpan={6}
                                                className="empty-users-table"
                                            >

                                                <div className="empty-users-content">

                                                    <UserRoundCog size={36} />

                                                    <p>
                                                        No hay personal médico para mostrar
                                                    </p>

                                                    <span>
                                                        El personal médico registrado aparecerá en este espacio.
                                                    </span>

                                                </div>

                                            </td>

                                        </tr>

                                    )}

                                </tbody>

                            </table>

                        </div>

                        <Paginador
                            paginaActual={paginaActual}
                            totalPaginas={totalPaginas}
                            cambiarPagina={cambiarPagina}
                            activo={
                                !cargando &&
                                registrosFiltrados.length > POR_PAGINA
                            }
                        />

                    </section>

                )}

            </main>

            {/* MODAL USUARIO */}

            {modalUsuarioAbierto && (

                <ModalNuevoUsuario
                    cerrarModal={cerrarModalUsuario}
                    onGuardado={guardado}
                    usuarioEditar={usuarioEditar}
                />

            )}

            {/* MODAL PERSONAL MÉDICO */}

            {modalPersonalMedicoAbierto && (

                <ModalNuevoPersonalMedico
                    cerrarModal={cerrarModalPersonal}
                    onGuardado={guardado}
                    personalEditar={personalEditar}
                />

            )}

            {/* ALERTAS */}

            {alerta && (

                <AlertaDentalRomo
                    titulo={alerta.titulo}
                    mensaje={alerta.mensaje}
                    tipo={alerta.tipo}
                    confirmar={false}
                    textoConfirmar="Aceptar"
                    alConfirmar={() => setAlerta(null)}
                />

            )}

        </div>

    );
};

export default UsuariosDoctora;