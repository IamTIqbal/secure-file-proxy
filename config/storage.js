const { S3Client } = require('@aws-sdk/client-s3');

const storageType = process.env.STORAGE_TYPE || 'local';

let s3Client = null;

if (storageType === 's3') {
  s3Client = new S3Client({
    region: process.env.AWS_REGION || 'us-east-1',
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY,
      secretAccessKey: process.env.AWS_SECRET_KEY,
    },
  });
}

module.exports = { storageType, s3Client };
