import { createCipheriv, createDecipheriv, pbkdf2Sync, randomBytes } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const MAGIC = Buffer.from('SSMGCM1\0', 'ascii');
const SALT_LEN = 16;
const IV_LEN = 12;
const TAG_LEN = 16;
const ITERATIONS = 100_000;

const [, , mode, inputPath, outputPath] = process.argv;
const passphrase = process.env.BACKUP_ENCRYPTION_KEY;

if (!passphrase) {
  console.error('ERROR: BACKUP_ENCRYPTION_KEY is required.');
  process.exit(1);
}

if (!mode || !inputPath || !outputPath || !['encrypt', 'decrypt'].includes(mode)) {
  console.error('Usage: node crypto-gcm.mjs <encrypt|decrypt> <input> <output>');
  process.exit(1);
}

if (mode === 'encrypt') {
  const plaintext = readFileSync(inputPath);
  const salt = randomBytes(SALT_LEN);
  const iv = randomBytes(IV_LEN);
  const key = pbkdf2Sync(passphrase, salt, ITERATIONS, 32, 'sha512');
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();
  writeFileSync(outputPath, Buffer.concat([MAGIC, salt, iv, tag, ciphertext]));
} else {
  const payload = readFileSync(inputPath);
  const headerLen = MAGIC.length + SALT_LEN + IV_LEN + TAG_LEN;
  if (payload.length < headerLen || !payload.subarray(0, MAGIC.length).equals(MAGIC)) {
    console.error('ERROR: Invalid encrypted backup format or header.');
    process.exit(1);
  }
  let offset = MAGIC.length;
  const salt = payload.subarray(offset, offset + SALT_LEN);
  offset += SALT_LEN;
  const iv = payload.subarray(offset, offset + IV_LEN);
  offset += IV_LEN;
  const tag = payload.subarray(offset, offset + TAG_LEN);
  offset += TAG_LEN;
  const ciphertext = payload.subarray(offset);

  const key = pbkdf2Sync(passphrase, salt, ITERATIONS, 32, 'sha512');
  const decipher = createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  const plaintext = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  writeFileSync(outputPath, plaintext);
}
