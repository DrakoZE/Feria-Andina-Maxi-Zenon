CREATE SEQUENCE IF NOT EXISTS pedido_codigo_seq START WITH 1;

CREATE TABLE IF NOT EXISTS cooperativa (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nombre VARCHAR(150) NOT NULL UNIQUE,
  localidad VARCHAR(120) NOT NULL,
  provincia VARCHAR(100) NOT NULL,
  activa BOOLEAN NOT NULL DEFAULT TRUE,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS usuario (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email VARCHAR(254) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  rol VARCHAR(20) NOT NULL CHECK (rol IN ('comprador', 'cooperativa')),
  cooperativa_id BIGINT REFERENCES cooperativa(id) ON DELETE RESTRICT,
  nombre VARCHAR(150) NOT NULL,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK ((rol = 'cooperativa' AND cooperativa_id IS NOT NULL)
      OR (rol = 'comprador' AND cooperativa_id IS NULL))
);

CREATE TABLE IF NOT EXISTS producto (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  cooperativa_id BIGINT NOT NULL REFERENCES cooperativa(id) ON DELETE RESTRICT,
  sku VARCHAR(64) NOT NULL UNIQUE,
  nombre VARCHAR(150) NOT NULL,
  descripcion TEXT,
  precio NUMERIC(12, 2) NOT NULL CHECK (precio > 0),
  stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  unidad_medida VARCHAR(30) NOT NULL,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pedido (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  codigo VARCHAR(30) NOT NULL UNIQUE,
  cooperativa_id BIGINT NOT NULL REFERENCES cooperativa(id) ON DELETE RESTRICT,
  comprador_id BIGINT NOT NULL REFERENCES usuario(id) ON DELETE RESTRICT,
  estado VARCHAR(20) NOT NULL DEFAULT 'recibido'
    CHECK (estado IN ('recibido', 'preparado', 'entregado')),
  total NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (total >= 0),
  observaciones TEXT,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS detalle_pedido (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  pedido_id BIGINT NOT NULL REFERENCES pedido(id) ON DELETE CASCADE,
  producto_id BIGINT NOT NULL REFERENCES producto(id) ON DELETE RESTRICT,
  cantidad INTEGER NOT NULL CHECK (cantidad > 0),
  precio_unitario NUMERIC(12, 2) NOT NULL CHECK (precio_unitario >= 0),
  descuento NUMERIC(3, 2) NOT NULL DEFAULT 0 CHECK (descuento BETWEEN 0 AND 1),
  subtotal NUMERIC(12, 2) GENERATED ALWAYS AS
    (ROUND(cantidad * precio_unitario * (1 - descuento), 2)) STORED,
  UNIQUE (pedido_id, producto_id)
);

CREATE INDEX IF NOT EXISTS producto_cooperativa_activo_idx
  ON producto (cooperativa_id, activo);
CREATE INDEX IF NOT EXISTS pedido_cooperativa_fecha_idx
  ON pedido (cooperativa_id, creado_en);
CREATE INDEX IF NOT EXISTS pedido_comprador_fecha_idx
  ON pedido (comprador_id, creado_en);
CREATE INDEX IF NOT EXISTS detalle_pedido_producto_idx
  ON detalle_pedido (producto_id);
