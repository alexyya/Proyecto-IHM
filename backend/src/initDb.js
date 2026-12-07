// Base de datos al arrancar:
// 1) Si está vacía (primer despliegue), ejecuta schema.sql y seed.sql.
// 2) Aplica una sola vez cada script de database/migraciones (en orden por nombre)
//    y lo registra en la tabla «migraciones». Así una base existente recibe los cambios nuevos.
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const { config } = require('./db');

const CARPETA_SQL = path.join(__dirname, '..', '..', 'database');
const CARPETA_MIGRACIONES = path.join(CARPETA_SQL, 'migraciones');

/** En la nube la base de datos ya existe y tiene otro nombre: se quitan CREATE DATABASE y USE. */
function adaptarScript(sql) {
  return sql
    .replace(/CREATE DATABASE[\s\S]*?;/i, '')
    .replace(/^\s*USE\s+\w+\s*;/gim, '');
}

const listarMigraciones = () => (fs.existsSync(CARPETA_MIGRACIONES)
  ? fs.readdirSync(CARPETA_MIGRACIONES).filter((f) => f.endsWith('.sql')).sort()
  : []);

async function prepararBaseDeDatos() {
  const { waitForConnections, connectionLimit, ...datos } = config;
  const conexion = await mysql.createConnection({ ...datos, multipleStatements: true });
  const avisos = [];
  try {
    const [filas] = await conexion.query(
      "SELECT COUNT(*) AS n FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'usuarios'"
    );
    const estabaVacia = Number(filas[0].n) === 0;
    if (estabaVacia) {
      for (const archivo of ['schema.sql', 'seed.sql']) {
        await conexion.query(adaptarScript(fs.readFileSync(path.join(CARPETA_SQL, archivo), 'utf8')));
      }
      avisos.push('Base de datos vacía: se crearon las tablas y los datos de ejemplo.');
    }

    await conexion.query(`CREATE TABLE IF NOT EXISTS migraciones (
      nombre VARCHAR(150) PRIMARY KEY,
      aplicada DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);
    const [hechas] = await conexion.query('SELECT nombre FROM migraciones');
    const aplicadas = new Set(hechas.map((h) => h.nombre));

    for (const archivo of listarMigraciones()) {
      if (aplicadas.has(archivo)) continue;
      // schema.sql ya incluye los cambios de todas las migraciones: en una base nueva solo se registran
      if (!estabaVacia) {
        await conexion.query(adaptarScript(fs.readFileSync(path.join(CARPETA_MIGRACIONES, archivo), 'utf8')));
        avisos.push(`Migración aplicada: ${archivo}`);
      }
      await conexion.query('INSERT INTO migraciones (nombre) VALUES (?)', [archivo]);
    }
    return avisos;
  } finally {
    await conexion.end();
  }
}

module.exports = { prepararBaseDeDatos, adaptarScript };
