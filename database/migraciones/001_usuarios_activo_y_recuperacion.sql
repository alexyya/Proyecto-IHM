-- Migración 001 · Entrega final
-- 1) Los usuarios se desactivan en lugar de borrarse (conservan su historial de movimientos).
-- 2) Tabla de solicitudes de recuperación de contraseña (se guarda solo el hash del enlace).
ALTER TABLE usuarios ADD COLUMN activo BOOLEAN NOT NULL DEFAULT TRUE;

CREATE TABLE IF NOT EXISTS recuperaciones (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  usuario_id  INT NOT NULL,
  token_hash  CHAR(64) NOT NULL UNIQUE,
  expira      DATETIME NOT NULL,
  usado       BOOLEAN NOT NULL DEFAULT FALSE,
  creado      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_recuperaciones_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
