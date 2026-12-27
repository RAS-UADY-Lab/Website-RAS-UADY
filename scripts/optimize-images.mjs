import sharp from "sharp";
import fs from "fs";
import path from "path";

const INPUT_DIR = "./raw-images";
const OUTPUT_DIR = "./public/images";
const MAX_WIDTH = 1600; // Ancho máximo en píxeles
const QUALITY = 80; // Calidad del 1 al 100 (80 es ideal para web)

// Crea la carpeta de salida si no existe
if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

// Lee todos los archivos de la carpeta raw-images
const files = fs.readdirSync(INPUT_DIR);

for (const file of files) {
  // Ignora archivos ocultos (como .DS_Store)
  if (file.startsWith(".")) continue;

  const inputPath = path.join(INPUT_DIR, file);
  const fileNameWithoutExt = path.parse(file).name;
  // Limpia espacios y convierte el nombre a minúsculas (buena práctica web)
  const cleanName = fileNameWithoutExt.toLowerCase().replace(/\s+/g, "-");
  const outputPath = path.join(OUTPUT_DIR, `${cleanName}.webp`);

  try {
    await sharp(inputPath)
      .rotate() // Corrige automáticamente la orientación de fotos de celular
      .resize({ width: MAX_WIDTH, withoutEnlargement: true })
      .webp({ quality: QUALITY })
      .toFile(outputPath);

    console.log(`Lista: ${cleanName}.webp`);
  } catch (error) {
    console.error(`Error con ${file}:`, error.message);
  }
}
