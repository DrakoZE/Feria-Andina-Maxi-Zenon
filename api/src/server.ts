import { app } from './app.js';

const puerto = Number(process.env.PORT ?? 3000);

if (!process.env.AUTH_SECRET || process.env.AUTH_SECRET.length < 32) {
  throw new Error('AUTH_SECRET debe tener al menos 32 caracteres');
}

app.listen(puerto, () => {
  console.log(`API Feria Andina escuchando en el puerto ${puerto}`);
});
