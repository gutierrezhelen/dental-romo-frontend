
import {
    createContext,
    useContext,
    useState,
    useEffect
} from 'react';

import api from '../api/axios';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {

    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    /*
    |--------------------------------------------------------------------------
    | NORMALIZAR DATOS DEL USUARIO
    |--------------------------------------------------------------------------
    */

    const normalizarUsuario = (datos) => {

        if (
            !datos ||
            typeof datos !== 'object' ||
            Array.isArray(datos)
        ) {
            throw new Error('Los datos del usuario no son válidos.');
        }

        const rol = Number(datos.id_rol);

        if (![1, 2, 3].includes(rol)) {
            throw new Error('El usuario no tiene un rol válido.');
        }

        return {
            ...datos,
            id_rol: rol,
            id_tipo: Number(datos.id_tipo),
            id_acceso: Number(datos.id_acceso)
        };
    };

    /*
    |--------------------------------------------------------------------------
    | RECUPERAR SESIÓN
    |--------------------------------------------------------------------------
    */

    useEffect(() => {

        const recuperarSesion = () => {

            const token = localStorage.getItem('token');
            const savedUser = localStorage.getItem('user');

            if (!token || !savedUser) {

                localStorage.removeItem('token');
                localStorage.removeItem('user');

                setUser(null);
                setLoading(false);

                return;
            }

            try {

                const usuarioGuardado = JSON.parse(savedUser);

                setUser(normalizarUsuario(usuarioGuardado));

            } catch (error) {

                console.error(
                    'No se pudo recuperar la sesión:',
                    error
                );

                localStorage.removeItem('token');
                localStorage.removeItem('user');

                setUser(null);

            } finally {

                setLoading(false);

            }
        };

        recuperarSesion();

    }, []);

    /*
    |--------------------------------------------------------------------------
    | INICIAR SESIÓN
    |--------------------------------------------------------------------------
    */

    const login = async (identificador, contrasena) => {

        const response = await api.post('/login', {

            nombre_usuario: identificador,
            correo: identificador,
            usuario: identificador,

            contrasena,
            password: contrasena

        });

        const {
            access_token,
            user: datosUsuario
        } = response.data;

        if (!access_token || !datosUsuario) {

            throw new Error(
                'El servidor no devolvió los datos necesarios para iniciar sesión.'
            );

        }

        const usuarioNormalizado = normalizarUsuario(datosUsuario);

        localStorage.setItem('token', access_token);

        localStorage.setItem(
            'user',
            JSON.stringify(usuarioNormalizado)
        );

        setUser(usuarioNormalizado);

        return {
            ...response.data,
            user: usuarioNormalizado
        };

    };

    /*
    |--------------------------------------------------------------------------
    | CERRAR SESIÓN
    |--------------------------------------------------------------------------
    */

    const logout = async () => {

        try {

            await api.post('/logout');

        } catch (error) {

            console.error(
                'Error al notificar el cierre de sesión:',
                error.response?.data || error.message
            );

        } finally {

            localStorage.removeItem('token');
            localStorage.removeItem('user');

            setUser(null);

        }

    };

    /*
    |--------------------------------------------------------------------------
    | IDENTIFICAR PERMISOS POR ROL
    |--------------------------------------------------------------------------
    */

    const rol = Number(user?.id_rol);

    const esDentista = rol === 1;
    const esRecepcionista = rol === 2;
    const esPaciente = rol === 3;

    const autenticado = !!user;

    return (

        <AuthContext.Provider
            value={{
                user,
                login,
                logout,
                loading,

                rol,

                esDentista,
                esRecepcionista,
                esPaciente,

                autenticado
            }}
        >

            {children}

        </AuthContext.Provider>

    );

};

/*
|--------------------------------------------------------------------------
| HOOK DE AUTENTICACIÓN
|--------------------------------------------------------------------------
*/

export function useAuth() {

    const context = useContext(AuthContext);

    if (!context) {

        throw new Error(
            'useAuth debe usarse dentro de un AuthProvider'
        );

    }

    return context;

}
