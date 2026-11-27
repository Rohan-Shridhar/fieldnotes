import {
  BlendMode,
  PDFDocument,
  StandardFonts,
  rgb
} from 'pdf-lib';
import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const KEY_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const imageCache = new Map();

function imagePaths(fileName) {
  return [
    fileURLToPath(new URL(`../images/${fileName}`, import.meta.url)),
    join(process.cwd(), 'images', fileName)
  ];
}

/**
 * Read an image from the images folder once per process.
 * Returns null when the file cannot be found so that
 * certificate generation still succeeds.
 */
function loadImageBytes(fileName) {
  if (!imageCache.has(fileName)) {
    imageCache.set(
      fileName,
      (async () => {
        for (const candidate of imagePaths(fileName)) {
          try {
            return await readFile(candidate);
          } catch {
            // Try the next candidate location.
          }
        }

        return null;
      })()
    );
  }

  return imageCache.get(fileName);
}

/**
 * Embed an image, returning null if it is missing or invalid.
 */
async function embedImage(pdf, fileName) {
  const bytes = await loadImageBytes(fileName);

  if (!bytes) return null;

  try {
    return await pdf.embedPng(bytes);
  } catch (error) {
    console.error(`Certificate image ${fileName} could not be embedded:`, error);
    return null;
  }
}

/**
 * Generate a cryptographically random 12-character key.
 */
export function createCertificateKey() {
  const bytes = randomBytes(12);

  let key = '';

  for (const byte of bytes) {
    key += KEY_ALPHABET[byte % KEY_ALPHABET.length];
  }

  return key;
}

function cleanText(value, maxLength) {
  return String(value ?? '')
    .replace(/[\r\n\t]+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

/**
 * Create the learner's PDF certificate.
 */
export async function buildCertificate({
  name,
  email,
  score,
  completedAt,
  key
}) {
  const safeName = cleanText(name, 80);
  const safeEmail = cleanText(email, 120);
  const safeKey = cleanText(key, 12);

  const numericScore = Number(score);

  if (safeName.length < 2) {
    throw new Error('A valid learner name is required.');
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(safeEmail)) {
    throw new Error('A valid email address is required.');
  }

  if (
    !Number.isInteger(numericScore) ||
    numericScore < 4 ||
    numericScore > 5
  ) {
    throw new Error(
      'The learner must pass the assessment to receive a certificate.'
    );
  }

  if (!/^[A-Z2-9]{12}$/.test(safeKey)) {
    throw new Error('A valid completion key is required.');
  }

  const date = new Date(completedAt);

  const validDate = Number.isNaN(date.getTime())
    ? new Date()
    : date;

  const dateLabel = new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Kolkata'
  }).format(validDate);

  const pdf = await PDFDocument.create();

  pdf.setTitle(
    'AI Fundamentals — Certificate of Completion'
  );

  pdf.setAuthor('Fieldnotes Learning Series');

  pdf.setSubject(
    'Completion of the AI Fundamentals learning programme'
  );

  pdf.setKeywords([
    'AI Fundamentals',
    'certificate',
    'learning'
  ]);

  const page = pdf.addPage([842, 595]);

  const { width, height } = page.getSize();

  const ink = rgb(0.13, 0.17, 0.15);
  const green = rgb(0.19, 0.36, 0.29);
  const muted = rgb(0.43, 0.49, 0.44);
  const line = rgb(0.81, 0.85, 0.81);
  const paper = rgb(0.985, 0.988, 0.97);
  const black = rgb(0, 0, 0);

  const serif = await pdf.embedFont(
    StandardFonts.TimesRoman
  );

  const serifItalic = await pdf.embedFont(
    StandardFonts.TimesRomanItalic
  );

  const sans = await pdf.embedFont(
    StandardFonts.Helvetica
  );

  const sansBold = await pdf.embedFont(
    StandardFonts.HelveticaBold
  );

  const logo = await embedImage(pdf, 'logo.png');
  const background = await embedImage(pdf, 'certificate-bg.png');
  const signature = await embedImage(pdf, 'signature.png');

  // Certificate background
  page.drawRectangle({
    x: 0,
    y: 0,
    width,
    height,
    color: paper
  });

  // Decorative background artwork covers the full page
  if (background) {
    page.drawImage(background, {
      x: 0,
      y: 0,
      width,
      height
    });
  }

  // Outer border
  page.drawRectangle({
    x: 22,
    y: 22,
    width: width - 44,
    height: height - 44,
    borderColor: line,
    borderWidth: 1
  });

  // Header logo, on a paper plate so it reads over the dotted artwork
  if (logo) {
    page.drawRectangle({
      x: 55,
      y: height - 89,
      width: 32,
      height: 32,
      color: paper
    });

    page.drawImage(logo, {
      x: 58,
      y: height - 86,
      width: 26,
      height: 26
    });
  }

  // Header
  page.drawText('FIELDNOTES', {
    x: logo ? 96 : 58,
    y: height - 73,
    size: 12,
    font: sansBold,
    color: black,
    characterSpacing: 2
  });

  const seriesLabel = 'LEARNING SERIES';
  const seriesSpacing = 1.3;
  const seriesWidth =
    sansBold.widthOfTextAtSize(seriesLabel, 11) +
    seriesSpacing * (seriesLabel.length - 1);

  page.drawText(seriesLabel, {
    x: width - 58 - seriesWidth,
    y: height - 73,
    size: 11,
    font: sansBold,
    color: black,
    characterSpacing: seriesSpacing
  });

  page.drawLine({
    start: { x: 58, y: height - 91 },
    end: { x: width - 58, y: height - 91 },
    thickness: 1,
    color: line
  });

  // Helper for centered text
  const centered = (text, y, size, font, color) => {
    const textWidth = font.widthOfTextAtSize(
      text,
      size
    );

    page.drawText(text, {
      x: (width - textWidth) / 2,
      y,
      size,
      font,
      color
    });
  };

  // Main content
  centered(
    'CERTIFICATE OF COMPLETION',
    423,
    10,
    sansBold,
    muted
  );

  centered(
    'AI Fundamentals',
    360,
    39,
    serif,
    green
  );

  centered(
    'This is to acknowledge that',
    319,
    13,
    serifItalic,
    muted
  );

  centered(
    safeName,
    271,
    29,
    serif,
    ink
  );

  page.drawLine({
    start: { x: 205, y: 256 },
    end: { x: width - 205, y: 256 },
    thickness: 0.8,
    color: line
  });

  centered(
    'has completed the introductory learning programme in Artificial Intelligence Fundamentals,',
    224,
    11,
    sans,
    muted
  );

  centered(
    'including three learning lessons and a knowledge assessment.',
    205,
    11,
    sans,
    muted
  );

  // Completion details
  page.drawText('DATE OF COMPLETION', {
    x: 235,
    y: 146,
    size: 7,
    font: sansBold,
    color: muted,
    characterSpacing: 1
  });

  page.drawText(dateLabel, {
    x: 235,
    y: 124,
    size: 13,
    font: serif,
    color: ink
  });

  page.drawText('ASSESSMENT SCORE', {
    x: 500,
    y: 146,
    size: 7,
    font: sansBold,
    color: muted,
    characterSpacing: 1
  });

  page.drawText(`${numericScore} / 5`, {
    x: 500,
    y: 124,
    size: 13,
    font: serif,
    color: ink
  });

  // Authorised signature, right aligned with the page margins
  if (signature) {
    const signatureWidth = 104;
    const signatureHeight =
      (signatureWidth * signature.height) / signature.width;
    const signatureX = width - 58 - signatureWidth;

    // The signature artwork sits on white, so multiply blending
    // drops the white out and keeps the background intact.
    page.drawImage(signature, {
      x: signatureX,
      y: 126,
      width: signatureWidth,
      height: signatureHeight,
      blendMode: BlendMode.Multiply
    });

    page.drawText('FIELDNOTES', {
      x: signatureX,
      y: 112,
      size: 7,
      font: sansBold,
      color: muted,
      characterSpacing: 1
    });
  }

  // Footer
  page.drawLine({
    start: { x: 58, y: 96 },
    end: { x: width - 58, y: 96 },
    thickness: 0.8,
    color: line
  });

  page.drawText('COMPLETION KEY', {
    x: 58,
    y: 70,
    size: 9,
    font: sansBold,
    color: black,
    characterSpacing: 1
  });

  page.drawText(safeKey, {
    x: 170,
    y: 68,
    size: 13,
    font: sansBold,
    color: black,
    characterSpacing: 2
  });

  page.drawText('PERSONAL COMPLETION RECORD', {
    x: width - 238,
    y: 70,
    size: 7,
    font: sans,
    color: muted,
    characterSpacing: 0.8
  });

  return Buffer.from(await pdf.save());
}