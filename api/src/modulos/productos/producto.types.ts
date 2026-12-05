export interface ProductoCatalogo {
  id: number;
  nombre: string;
  precio: number;
  stock: number;
}

export interface FiltrosListarProductos {
  cooperativaId: number;
  pagina: number;
}
