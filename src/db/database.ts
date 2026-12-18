import type { SQLiteDatabase } from 'expo-sqlite';

// Versión actual del esquema. Súbela cada vez que cambies las tablas.
const VERSION_BD = 4;

/**
 * Crea o actualiza las tablas paso a paso. Se ejecuta UNA vez al abrir la app
 * (la llama <SQLiteProvider onInit={migrarBaseDeDatos}>).
 * Cada bloque "if (versionActual < N)" es una migración: nunca se borra,
 * así un teléfono con la versión 1 sube a la 2 sin perder datos.
 */
export async function migrarBaseDeDatos(db: SQLiteDatabase): Promise<void> {
  const fila = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let versionActual = fila?.user_version ?? 0;

  if (versionActual >= VERSION_BD) return; // ya está al día

  // Versión 1 · Semana 7: tabla de reportes
  if (versionActual < 1) {
    await db.execAsync(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS reportes (
        id         INTEGER PRIMARY KEY AUTOINCREMENT,
        titulo     TEXT    NOT NULL,
        categoria  TEXT    NOT NULL,
        barrio     TEXT    NOT NULL,
        resuelto   INTEGER NOT NULL DEFAULT 0,
        creado_en  TEXT    NOT NULL
      );
    `);
    versionActual = 1;
  }

  // Versión 2 · Semana 8: usuarios, sesiones y dueño de cada reporte
  if (versionActual < 2) {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS usuarios (
        id         INTEGER PRIMARY KEY AUTOINCREMENT,
        nombre     TEXT NOT NULL,
        correo     TEXT NOT NULL UNIQUE,
        hash       TEXT NOT NULL,
        sal        TEXT NOT NULL,
        creado_en  TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS sesiones (
        token      TEXT PRIMARY KEY,
        usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
        expira_en  TEXT NOT NULL
      );
      ALTER TABLE reportes ADD COLUMN usuario_id INTEGER REFERENCES usuarios(id);
    `);
    versionActual = 2;
  }

  // Versión 3 · Semana 9: foto y ubicación de cada reporte
  if (versionActual < 3) {
    await db.execAsync(`
      ALTER TABLE reportes ADD COLUMN foto_uri TEXT;
      ALTER TABLE reportes ADD COLUMN latitud REAL;
      ALTER TABLE reportes ADD COLUMN longitud REAL;
    `);
    versionActual = 3;
  }

  // Versión 4 · Semana 10: id del reporte en la nube (Supabase). NULL = aún no publicado
  if (versionActual < 4) {
    await db.execAsync(`
      ALTER TABLE reportes ADD COLUMN remoto_id INTEGER;
    `);
    versionActual = 4;
  }

  await db.execAsync(`PRAGMA user_version = ${VERSION_BD}`);
}