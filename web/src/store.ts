import { configureStore, createSlice, type PayloadAction } from '@reduxjs/toolkit';

export interface Usuario {
  usuarioId: number;
  rol: 'comprador' | 'cooperativa';
  cooperativaId: number | null;
  nombre: string;
}

interface SesionGuardada {
  token: string;
  usuario: Usuario;
}

interface SesionState {
  token: string | null;
  usuario: Usuario | null;
}

function recuperarSesion(): SesionState {
  const valor = sessionStorage.getItem('feria-andina-sesion');
  if (!valor) return { token: null, usuario: null };
  try {
    const guardada: unknown = JSON.parse(valor);
    if (
      typeof guardada === 'object' && guardada !== null &&
      'token' in guardada && typeof guardada.token === 'string' &&
      'usuario' in guardada && typeof guardada.usuario === 'object' && guardada.usuario !== null
    ) {
      const usuario = guardada.usuario as Usuario;
      if (usuario.rol === 'comprador' || usuario.rol === 'cooperativa') {
        return { token: guardada.token, usuario };
      }
    }
  } catch {
    sessionStorage.removeItem('feria-andina-sesion');
  }
  return { token: null, usuario: null };
}

const sesionSlice = createSlice({
  name: 'sesion',
  initialState: recuperarSesion(),
  reducers: {
    iniciar: (state, action: PayloadAction<SesionGuardada>) => {
      state.token = action.payload.token;
      state.usuario = action.payload.usuario;
      sessionStorage.setItem('feria-andina-sesion', JSON.stringify(action.payload));
    },
    cerrar: (state) => {
      state.token = null;
      state.usuario = null;
      sessionStorage.removeItem('feria-andina-sesion');
    },
  },
});

export const { iniciar, cerrar } = sesionSlice.actions;
export const store = configureStore({ reducer: { sesion: sesionSlice.reducer } });
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
