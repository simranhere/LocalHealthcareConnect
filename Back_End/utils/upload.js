// Saves an uploaded file (express-fileupload object).
// Uses Cloudinary when its keys are in .env, otherwise stores the file in
// the local /uploads folder (served by Express at /uploads/...).
const path = require("path");
const fs = require("fs");
const { cloudinary, isCloudinaryConfigured } = require("../config/config");

const UPLOAD_DIR = path.join(__dirname, "..", "uploads");
const ALLOWED = [".jpg", ".jpeg", ".png", ".webp", ".gif"];

async function saveFile(file, folder) {
  if (!file) return "";
  const ext = path.extname(file.name || "").toLowerCase();
  if (!ALLOWED.includes(ext)) throw new Error("Only image files (jpg, png, webp, gif) are allowed");

  if (isCloudinaryConfigured) {
    const r = await cloudinary.uploader.upload(file.tempFilePath, {
      resource_type: "image",
      folder: "healthcare-connect/" + folder,
    });
    return r.secure_url;
  }

  if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  const name = `${folder}-${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`;
  await file.mv(path.join(UPLOAD_DIR, name));
  return "/uploads/" + name;
}

// req.files.<field> may be a single file or an array of files
function asArray(f) {
  if (!f) return [];
  return Array.isArray(f) ? f : [f];
}

module.exports = { saveFile, asArray };
