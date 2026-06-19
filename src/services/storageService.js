const fs = require('fs');
const fsp = require('fs').promises;
const path = require('path');
const {
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} = require('@aws-sdk/client-s3');
const { s3Client, storageType } = require('../../config/storage');

const LOCAL_DIR = path.join(__dirname, '../../uploads');

// Ensure local storage directory exists on startup
fs.mkdirSync(LOCAL_DIR, { recursive: true });

async function uploadFile(buffer, filename) {
  if (storageType === 's3') {
    await s3Client.send(
      new PutObjectCommand({
        Bucket: process.env.AWS_BUCKET_NAME,
        Key: filename,
        Body: buffer,
        ContentType: 'application/octet-stream',
      })
    );
    return `s3://${process.env.AWS_BUCKET_NAME}/${filename}`;
  }

  const filePath = path.join(LOCAL_DIR, filename);
  await fsp.writeFile(filePath, buffer);
  return filePath;
}

async function downloadFile(filename) {
  if (storageType === 's3') {
    const response = await s3Client.send(
      new GetObjectCommand({
        Bucket: process.env.AWS_BUCKET_NAME,
        Key: filename,
      })
    );
    const chunks = [];
    for await (const chunk of response.Body) {
      chunks.push(chunk);
    }
    return Buffer.concat(chunks);
  }

  return fsp.readFile(path.join(LOCAL_DIR, filename));
}

async function deleteFile(filename) {
  if (storageType === 's3') {
    await s3Client.send(
      new DeleteObjectCommand({
        Bucket: process.env.AWS_BUCKET_NAME,
        Key: filename,
      })
    );
    return;
  }

  const filePath = path.join(LOCAL_DIR, filename);
  await fsp.unlink(filePath).catch(() => {});
}

module.exports = { uploadFile, downloadFile, deleteFile };
