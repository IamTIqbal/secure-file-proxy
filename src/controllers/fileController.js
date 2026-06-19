const crypto = require('crypto');
const { v4: uuidv4 } = require('uuid');
const { encrypt, decrypt } = require('../services/encryptService');
const { uploadFile, downloadFile, deleteFile } = require('../services/storageService');
const File = require('../models/File');
const logger = require('../utils/logger');

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function validUUID(id) {
  return UUID_REGEX.test(id);
}

function safeFilename(name) {
  // Strip characters that would break the Content-Disposition header value
  return name.replace(/["\\\r\n]/g, '_');
}

async function upload(req, res) {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file provided' });
    }

    const { originalname, mimetype, size, buffer } = req.file;
    const checksum = crypto.createHash('sha256').update(buffer).digest('hex');
    const { encryptedData, key } = encrypt(buffer);
    const storedName = `${uuidv4()}.enc`;
    const owner = req.user?.id || 'anonymous';

    const storagePath = await uploadFile(encryptedData, storedName);

    let file;
    try {
      file = await File.create({
        originalName: originalname,
        storedName,
        mimeType: mimetype,
        size,
        encryptionKey: key,
        storagePath,
        owner,
        checksum,
      });
    } catch (dbErr) {
      // Orphan prevention: remove the uploaded blob if the DB record fails
      await deleteFile(storedName).catch(() => {});
      throw dbErr;
    }

    logger.info(`Uploaded: ${file.id} (${originalname})`);

    res.status(201).json({
      message: 'File uploaded and encrypted successfully',
      fileId: file.id,
      originalName: originalname,
      size,
      checksum,
    });
  } catch (err) {
    logger.error(`Upload failed: ${err.message}`);
    res.status(500).json({ error: 'Upload failed' });
  }
}

async function download(req, res) {
  try {
    if (!validUUID(req.params.id)) {
      return res.status(404).json({ error: 'File not found' });
    }

    const file = await File.findByIdWithKey(req.params.id);
    if (!file) {
      return res.status(404).json({ error: 'File not found' });
    }

    const requestOwner = req.user?.id || 'anonymous';
    if (file.owner !== requestOwner) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const encryptedBuffer = await downloadFile(file.stored_name);
    const decryptedBuffer = decrypt(encryptedBuffer, file.encryption_key);

    logger.info(`Downloaded: ${file.id} (${file.original_name})`);

    res.set({
      'Content-Type': file.mime_type,
      'Content-Disposition': `attachment; filename="${safeFilename(file.original_name)}"`,
      'Content-Length': decryptedBuffer.length,
    });

    res.send(decryptedBuffer);
  } catch (err) {
    logger.error(`Download failed: ${err.message}`);
    res.status(500).json({ error: 'Download failed' });
  }
}

async function listFiles(req, res) {
  try {
    const owner = req.user?.id || 'anonymous';
    const files = await File.findByOwner(owner);
    res.json({ files });
  } catch (err) {
    logger.error(`List failed: ${err.message}`);
    res.status(500).json({ error: 'Could not retrieve files' });
  }
}

async function remove(req, res) {
  try {
    if (!validUUID(req.params.id)) {
      return res.status(404).json({ error: 'File not found' });
    }

    const file = await File.findById(req.params.id);
    if (!file) {
      return res.status(404).json({ error: 'File not found' });
    }

    const requestOwner = req.user?.id || 'anonymous';
    if (file.owner !== requestOwner) {
      return res.status(403).json({ error: 'Access denied' });
    }

    await deleteFile(file.stored_name);
    await File.deleteById(req.params.id);

    logger.info(`Deleted: ${req.params.id}`);
    res.json({ message: 'File deleted successfully' });
  } catch (err) {
    logger.error(`Delete failed: ${err.message}`);
    res.status(500).json({ error: 'Delete failed' });
  }
}

module.exports = { upload, download, listFiles, remove };
