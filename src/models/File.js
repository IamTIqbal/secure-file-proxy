const { pool } = require('../../config/db');

async function create(data) {
  const { rows } = await pool.query(
    `INSERT INTO files
       (original_name, stored_name, mime_type, size, encryption_key, storage_path, owner, checksum)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING id, original_name, stored_name, mime_type, size, storage_path, owner, checksum, created_at`,
    [
      data.originalName,
      data.storedName,
      data.mimeType,
      data.size,
      data.encryptionKey,
      data.storagePath,
      data.owner,
      data.checksum,
    ]
  );
  return rows[0];
}

async function findById(id) {
  const { rows } = await pool.query(
    `SELECT id, original_name, stored_name, mime_type, size, storage_path, owner, checksum, created_at
     FROM files WHERE id = $1`,
    [id]
  );
  return rows[0] || null;
}

// Includes encryption_key — only used internally for decryption
async function findByIdWithKey(id) {
  const { rows } = await pool.query('SELECT * FROM files WHERE id = $1', [id]);
  return rows[0] || null;
}

async function findByOwner(owner) {
  const { rows } = await pool.query(
    `SELECT id, original_name, stored_name, mime_type, size, storage_path, owner, checksum, created_at
     FROM files WHERE owner = $1 ORDER BY created_at DESC`,
    [owner]
  );
  return rows;
}

async function deleteById(id) {
  await pool.query('DELETE FROM files WHERE id = $1', [id]);
}

module.exports = { create, findById, findByIdWithKey, findByOwner, deleteById };
