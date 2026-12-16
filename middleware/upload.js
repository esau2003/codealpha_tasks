// Product image uploads: whitelist of types, 2MB limit, random file names (the client's name is never used),
// and a check of the file's first bytes so a renamed .exe cannot pass as a .jpg.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const { HttpError } = require('./errors');

const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };
const DIR = path.join(__dirname, '..', 'public', 'uploads');

const SIGNATURES = {
  'image/jpeg': (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  'image/png': (b) => b.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  'image/webp': (b) => b.slice(0, 4).toString() === 'RIFF' && b.slice(8, 12).toString() === 'WEBP',
};

const upload = multer({
  storage: multer.diskStorage({
    destination: DIR,
    filename: (req, file, cb) => cb(null, crypto.randomBytes(12).toString('hex') + EXT[file.mimetype]),
  }),
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) =>
    EXT[file.mimetype] ? cb(null, true) : cb(new HttpError(400, 'Only JPG, PNG or WebP images are allowed')),
}).single('image');

const verifyContent = (req, res, next) => {
  if (!req.file) return next();
  const header = Buffer.alloc(12);
  const fd = fs.openSync(req.file.path, 'r');
  fs.readSync(fd, header, 0, 12, 0);
  fs.closeSync(fd);
  if (!SIGNATURES[req.file.mimetype](header)) {
    fs.unlink(req.file.path, () => {});
    return next(new HttpError(400, 'That file is not a valid image'));
  }
  next();
};

module.exports = [upload, verifyContent];
