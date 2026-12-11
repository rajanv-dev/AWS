import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { v4 as uuidv4 } from 'uuid';
import {
  getFileFromDb,
  getOrganizationById,
  listFilesFromDb,
  saveActivityLogToDb,
  saveFileToDb
} from './tenantRepository.js';

const BUCKET_NAME = process.env.S3_BUCKET_NAME || 'tenantcloud-files-dev';
const PRESIGN_EXPIRES_SECONDS = 300; // 5 minutes

let cachedS3 = null;
function getS3Client() {
  if (!cachedS3) {
    cachedS3 = new S3Client({ region: process.env.AWS_REGION || 'ap-south-1' });
  }
  return cachedS3;
}

function useAwsS3() {
  return process.env.APP_MODE === 'aws' || process.env.USE_S3 === 'true';
}

function sanitizeFileName(name) {
  return name.replace(/\.\.+/g, '_').replace(/[^a-zA-Z0-9._-]/g, '_');
}

async function recordFileLog(tenantId, actor, action, resource, severity = 'INFO') {
  const org = await getOrganizationById(tenantId);
  await saveActivityLogToDb({
    recordId: `log_${uuidv4().slice(0, 8)}`,
    tenantId,
    tenantName: org?.name || tenantId,
    actor: actor.email,
    role: actor.role,
    action,
    resource,
    severity,
    timestamp: new Date().toISOString()
  });
}

export async function listTenantFiles(tenantId, { search = '' } = {}) {
  const q = search.trim().toLowerCase();
  const files = await listFilesFromDb(tenantId);
  const filtered = files.filter((f) => !q || f.fileName.toLowerCase().includes(q));
  filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  return filtered;
}

export async function createUploadUrl(tenantId, input, actor, s3ClientOverride = null) {
  const fileId = `file_${uuidv4().slice(0, 8)}`;
  const safeName = sanitizeFileName(input.fileName);
  const s3Key = `tenants/${tenantId}/${fileId}-${safeName}`;
  const now = new Date().toISOString();

  const fileRecord = {
    recordId: fileId,
    tenantId,
    fileName: input.fileName.trim(),
    mimeType: input.mimeType,
    fileSize: input.fileSize,
    s3Key,
    uploadedBy: actor.email,
    status: 'ACTIVE',
    createdAt: now,
    updatedAt: now
  };

  let uploadUrl;
  if (useAwsS3() || s3ClientOverride) {
    const client = s3ClientOverride || getS3Client();
    const command = new PutObjectCommand({
      Bucket: BUCKET_NAME,
      Key: s3Key,
      ContentType: input.mimeType
    });
    uploadUrl = await getSignedUrl(client, command, { expiresIn: PRESIGN_EXPIRES_SECONDS });
  } else {
    uploadUrl = `http://localhost:4000/api/v1/files/local-mock-upload/${encodeURIComponent(s3Key)}`;
  }

  await saveFileToDb(fileRecord);
  await recordFileLog(tenantId, actor, 'FILE_UPLOADED', `${fileRecord.fileName} (${s3Key})`);

  return { file: fileRecord, uploadUrl, expiresIn: PRESIGN_EXPIRES_SECONDS };
}

export async function getDownloadUrl(tenantId, fileId, actor, s3ClientOverride = null) {
  const file = await getFileFromDb(tenantId, fileId);
  if (!file || file.tenantId !== tenantId || file.status === 'DELETED') {
    const err = new Error('File not found in your organization');
    err.statusCode = 404;
    throw err;
  }

  let downloadUrl;
  if (useAwsS3() || s3ClientOverride) {
    const client = s3ClientOverride || getS3Client();
    const command = new GetObjectCommand({
      Bucket: BUCKET_NAME,
      Key: file.s3Key
    });
    downloadUrl = await getSignedUrl(client, command, { expiresIn: PRESIGN_EXPIRES_SECONDS });
  } else {
    downloadUrl = `http://localhost:4000/api/v1/files/local-mock-download/${encodeURIComponent(file.s3Key)}`;
  }

  await recordFileLog(tenantId, actor, 'FILE_DOWNLOAD_URL_ISSUED', file.fileName);
  return { file, downloadUrl, expiresIn: PRESIGN_EXPIRES_SECONDS };
}

export async function deleteTenantFile(tenantId, fileId, actor, s3ClientOverride = null) {
  const file = await getFileFromDb(tenantId, fileId);
  if (!file || file.tenantId !== tenantId || file.status === 'DELETED') {
    const err = new Error('File not found in your organization');
    err.statusCode = 404;
    throw err;
  }

  if (useAwsS3() || s3ClientOverride) {
    const client = s3ClientOverride || getS3Client();
    await client.send(
      new DeleteObjectCommand({
        Bucket: BUCKET_NAME,
        Key: file.s3Key
      })
    );
  }

  const now = new Date().toISOString();
  await saveFileToDb({
    ...file,
    status: 'DELETED',
    deletedAt: now,
    updatedAt: now
  });

  await recordFileLog(tenantId, actor, 'FILE_DELETED', file.fileName, 'WARNING');
  return { message: 'File deleted', recordId: fileId };
}
