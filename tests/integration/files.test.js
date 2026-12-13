import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { loginHandler } from '../../backend/functions/auth.js';
import {
  deleteFileHandler,
  getDownloadUrlHandler,
  listFilesHandler,
  requestUploadUrlHandler
} from '../../backend/functions/files.js';

async function getToken(email) {
  const res = await loginHandler({
    body: JSON.stringify({ email, password: 'Tenant@123' })
  });
  return JSON.parse(res.body).token;
}

describe('Phase 8: Tenant-Scoped S3 File Management', () => {
  it('issues tenant-prefixed upload URL, lists files, and issues download URL', async () => {
    const token = await getToken('ananya.d@sxit.edu.in');
    const authHeader = { Authorization: `Bearer ${token}` };

    const uploadRes = await requestUploadUrlHandler({
      headers: authHeader,
      body: JSON.stringify({
        fileName: 'Syllabus 2026.pdf',
        mimeType: 'application/pdf',
        fileSize: 102400
      })
    });
    assert.equal(uploadRes.statusCode, 201);
    const { file, uploadUrl, expiresIn } = JSON.parse(uploadRes.body);
    assert.ok(file.s3Key.startsWith('tenants/org_college_01/'));
    assert.ok(uploadUrl);
    assert.equal(expiresIn, 300);

    const listRes = await listFilesHandler({ headers: authHeader });
    assert.equal(listRes.statusCode, 200);
    const { files } = JSON.parse(listRes.body);
    assert.ok(files.every((f) => f.tenantId === 'org_college_01'));
    assert.ok(files.some((f) => f.recordId === file.recordId));

    const dlRes = await getDownloadUrlHandler({
      headers: authHeader,
      pathParameters: { fileId: file.recordId }
    });
    assert.equal(dlRes.statusCode, 200);
    assert.ok(JSON.parse(dlRes.body).downloadUrl);

    const delRes = await deleteFileHandler({
      headers: authHeader,
      pathParameters: { fileId: file.recordId }
    });
    assert.equal(delRes.statusCode, 200);
  });

  it('rejects files larger than 5 MB with 400 Validation Error', async () => {
    const token = await getToken('ananya.d@sxit.edu.in');
    const res = await requestUploadUrlHandler({
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        fileName: 'huge.zip',
        mimeType: 'application/pdf',
        fileSize: 10 * 1024 * 1024
      })
    });
    assert.equal(res.statusCode, 400);
  });

  it('rejects unsupported or dangerous file types with 400 Validation Error', async () => {
    const token = await getToken('ananya.d@sxit.edu.in');
    const exeRes = await requestUploadUrlHandler({
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        fileName: 'malware.exe',
        mimeType: 'application/x-msdownload',
        fileSize: 2048
      })
    });
    assert.equal(exeRes.statusCode, 400);

    const htmlRes = await requestUploadUrlHandler({
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        fileName: 'xss.html',
        mimeType: 'text/html',
        fileSize: 512
      })
    });
    assert.equal(htmlRes.statusCode, 400);
  });

  it('prevents EMPLOYEE from deleting files (403) and blocks cross-tenant file access', async () => {
    const empToken = await getToken('vikram.k@sxit.edu.in');
    const delByEmp = await deleteFileHandler({
      headers: { Authorization: `Bearer ${empToken}` },
      pathParameters: { fileId: 'file_101' }
    });
    assert.equal(delByEmp.statusCode, 403);

    const hospitalToken = await getToken('kavita.m@apollocare.org');
    const crossDl = await getDownloadUrlHandler({
      headers: { Authorization: `Bearer ${hospitalToken}` },
      pathParameters: { fileId: 'file_101' }
    });
    assert.equal(crossDl.statusCode, 404);

    const spoofList = await listFilesHandler({
      headers: {
        Authorization: `Bearer ${hospitalToken}`,
        'x-tenant-id': 'org_college_01'
      }
    });
    assert.equal(spoofList.statusCode, 403);
  });
});
