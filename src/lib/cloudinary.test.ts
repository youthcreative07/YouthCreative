import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSignedCloudinaryUploadFields,
  isValidRemoteImageUrl,
  sanitizeFolderSlug,
} from './cloudinary';

test('sanitizeFolderSlug produces safe lowercase Cloudinary folder segments', () => {
  assert.equal(sanitizeFolderSlug('Dimas & Nadia 2027!'), 'dimas-nadia-2027');
  assert.equal(sanitizeFolderSlug('   '), 'general');
});

test('isValidRemoteImageUrl allows HTTPS public URLs and rejects loopback or HTTP URLs', () => {
  assert.equal(
    isValidRemoteImageUrl('https://res.cloudinary.com/demo/image/upload/v1/sample.jpg'),
    true
  );
  assert.equal(isValidRemoteImageUrl('http://res.cloudinary.com/demo/image/upload/sample.jpg'), false);
  assert.equal(isValidRemoteImageUrl('https://127.0.0.1/test.png'), false);
  assert.equal(isValidRemoteImageUrl('https://192.168.1.10/test.png'), false);
  assert.equal(isValidRemoteImageUrl('javascript:alert(1)'), false);
});

test('buildSignedCloudinaryUploadFields formats signed upload form fields accurately', () => {
  const fields = buildSignedCloudinaryUploadFields({
    cloudName: 'demo-cloud',
    apiKey: '123456',
    timestamp: '1700000000',
    signature: 'abcdef',
    folder: 'youthcreative/studio',
    allowedFormats: 'jpg,jpeg,png,webp',
  });
  assert.deepEqual(fields, {
    api_key: '123456',
    timestamp: '1700000000',
    folder: 'youthcreative/studio',
    allowed_formats: 'jpg,jpeg,png,webp',
    signature: 'abcdef',
  });
  assert.equal('cloudName' in fields, false);
});
