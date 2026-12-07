// Primer despliegue: si la base de datos está vacía, crea las tablas (schema.sql)
// y carga los datos de ejemplo (seed.sql). Si ya tiene datos, no hace nada.
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const { config } = require('./db');

const CARPETA_SQL = path.join(__dirname, '..', '..', 'database');

/** En la nube la base de datos ya existe y tiene otro nombre: se quitan CREATE DATABASE y USE. */
function adaptarScript(sql) {
  return sql
    .replace(/CREATE DATABASE[\s\S]*?;/i, '')
    .replace(/^\s*USE\s+\w+\s*;/gim, '');
}

async function inicializarSiEstaVacia() {
  const { waitForConnections, connectionLimit, ...datos } = config;
  const conexion = await mysql.createConnection({ ...datos, multipleStatements: true });
  try {
    const [filas] = await conexion.query(
      "SELECT COUNT(*) AS n FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'usuarios'"
    );
    if (Number(filas[0].n) > 0) return false;
    for (const archivo of ['schema.sql', 'seed.sql']) {
      const sql = fs.readFileSync(path.join(CARPETA_SQL, archivo), 'utf8');
      await conexion.query(adaptarScript(sql));
    }
    return true;
  } finally {
    await conexion.end();
  }
}

module.exports = { inicializarSiEstaVacia, adaptarScript };
