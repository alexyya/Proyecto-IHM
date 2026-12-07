// Conexión a MySQL mediante un pool de mysql2 (consultas parametrizadas)
const mysql = require('mysql2/promise');

const opciones = {
  waitForConnections: true,
  connectionLimit: 10,
  charset: 'utf8mb4',
  // Devuelve DATE/DATETIME como texto ("2026-09-12") para evitar desfases de zona horaria
  dateStrings: true,
  decimalNumbers: true,
};

/**
 * Datos de conexión:
 * - En la nube (Railway) basta la variable MYSQL_URL (mysql://usuario:clave@host:puerto/base).
 * - En local se usan las variables DB_* de backend/.env.
 */
/** Convierte MYSQL_URL (mysql://usuario:clave@host:puerto/base) en datos de conexión. */
function desdeUrl(texto) {
  const u = new URL(texto);
  return {
    host: u.hostname,
    port: Number(u.port || 3306),
    user: decodeURIComponent(u.username),
    password: decodeURIComponent(u.password),
    database: decodeURIComponent(u.pathname.replace(/^\//, '')),
  };
}

const config = {
  ...(process.env.MYSQL_URL
    ? desdeUrl(process.env.MYSQL_URL)
    : {
        host: process.env.DB_HOST || 'localhost',
        port: Number(process.env.DB_PORT || 3306),
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'plazavea_ihm',
      }),
  ...opciones,
};

const pool = mysql.createPool(config);

// NOW() y CURDATE() en hora de Lima (UTC-5) en cada conexión, para que movimientos y vencimientos tengan la hora local
pool.on('connection', (conexion) => {
  conexion.query("SET time_zone = '-05:00'");
});

/** Ejecuta una consulta parametrizada y devuelve solo las filas. */
async function query(sql, params = []) {
  const [rows] = await pool.query(sql, params);
  return rows;
}

module.exports = { pool, query, config };
