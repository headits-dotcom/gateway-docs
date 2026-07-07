/**
 * Bulk Import Tool
 * ============================================================================
 * Migrates an existing folder-based document archive into Gateway Docs.
 *
 * Expected folder layout:
 *
 *   <root>/
 *     <Department Name>/
 *       <Category Name>/
 *         some-document.pdf
 *         another-file.docx
 *
 * Department and Category folders are auto-created if they don't already
 * exist (matched by name, case-insensitive). Files directly under <root>
 * (no department/category folder) are imported as uncategorized documents.
 *
 * Usage:
 *   npm run bulk-import -- /path/to/archive --uploader=admin@gatewaygroup.edu.in
 *   npm run bulk-import -- /path/to/archive --uploader=admin@gatewaygroup.edu.in --publish
 *
 * Flags:
 *   --uploader=<email>   Required. Existing user email to attribute imports to.
 *   --publish            Optional. Publish documents immediately instead of
 *                         leaving them as DRAFT for review.
 *   --dry-run            Optional. Log what would be imported without writing
 *                         to the database or storage.
 * ============================================================================
 */
import fs from 'fs/promises';
import path from 'path';
import slugify from 'slugify';
import { v4 as uuid } from 'uuid';
import { PrismaClient } from '@prisma/client';
import { getStorageProvider } from '../src/services/storage';
import { extractSearchableText } from '../src/services/textExtraction.service';
import { generateDocumentQrCode } from '../src/services/qrcode.service';

const prisma = new PrismaClient();

const ALLOWED_EXTENSIONS = new Set(['.pdf', '.doc', '.docx', '.xls', '.xlsx']);
const MIME_BY_EXT: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.xls': 'application/vnd.ms-excel',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
};

interface Args {
  rootPath: string;
  uploaderEmail: string;
  publish: boolean;
  dryRun: boolean;
}

function parseArgs(): Args {
  const [rootPath, ...flags] = process.argv.slice(2);
  if (!rootPath) {
    console.error('Usage: npm run bulk-import -- <path> --uploader=<email> [--publish] [--dry-run]');
    process.exit(1);
  }

  const uploaderFlag = flags.find((f) => f.startsWith('--uploader='));
  const uploaderEmail = uploaderFlag?.split('=')[1];
  if (!uploaderEmail) {
    console.error('Missing required flag: --uploader=<email>');
    process.exit(1);
  }

  return {
    rootPath: path.resolve(rootPath),
    uploaderEmail,
    publish: flags.includes('--publish'),
    dryRun: flags.includes('--dry-run'),
  };
}

async function findOrCreateDepartment(name: string) {
  const existing = await prisma.department.findFirst({ where: { name: { equals: name, mode: 'insensitive' } } });
  if (existing) return existing;
  const code = slugify(name, { upper: true, strict: true }).slice(0, 10) || uuid().slice(0, 6).toUpperCase();
  return prisma.department.create({ data: { name, code } });
}

async function findOrCreateCategory(name: string) {
  const existing = await prisma.category.findFirst({ where: { name: { equals: name, mode: 'insensitive' } } });
  if (existing) return existing;
  const slug = slugify(name, { lower: true, strict: true });
  return prisma.category.create({ data: { name, slug } });
}

async function importFile(params: {
  filePath: string;
  departmentId: string | null;
  categoryId: string | null;
  uploaderId: string;
  publish: boolean;
  dryRun: boolean;
}) {
  const { filePath, departmentId, categoryId, uploaderId, publish, dryRun } = params;
  const ext = path.extname(filePath).toLowerCase();
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    console.log(`  skip (unsupported type): ${filePath}`);
    return;
  }

  const title = path.basename(filePath, ext).replace(/[_-]+/g, ' ').trim();
  console.log(`  importing: "${title}" ${dryRun ? '(dry run)' : ''}`);
  if (dryRun) return;

  const buffer = await fs.readFile(filePath);
  const mimeType = MIME_BY_EXT[ext];

  const storage = getStorageProvider();
  const uploadResult = await storage.upload({ buffer, fileName: path.basename(filePath), mimeType, folder: 'documents' });

  const extraction = await extractSearchableText(buffer, mimeType);
  const publicSlug = `${slugify(title, { lower: true, strict: true }).slice(0, 80)}-${uuid().slice(0, 6)}`;

  const document = await prisma.document.create({
    data: {
      title,
      status: publish ? 'PUBLISHED' : 'DRAFT',
      publishedAt: publish ? new Date() : null,
      categoryId,
      departmentId,
      publicSlug,
      uploadedById: uploaderId,
      searchVector: extraction.text || null,
      needsOcr: extraction.needsOcr,
    },
  });

  const version = await prisma.documentVersion.create({
    data: {
      documentId: document.id,
      versionNumber: 1,
      fileName: path.basename(filePath),
      fileUrl: uploadResult.fileUrl,
      fileSizeBytes: uploadResult.sizeBytes,
      mimeType,
      storageProvider: process.env.STORAGE_PROVIDER === 'SUPABASE' ? 'SUPABASE' : 'LOCAL',
      uploadedById: uploaderId,
    },
  });

  const qrCodeUrl = await generateDocumentQrCode(publicSlug);
  await prisma.document.update({ where: { id: document.id }, data: { currentVersionId: version.id, qrCodeUrl } });
}

interface WalkContext {
  departmentId: string | null;
  categoryId: string | null;
  uploaderId: string;
}

async function walk(dir: string, depth: number, context: WalkContext, args: Args) {
  const entries = await fs.readdir(dir, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      if (depth === 0) {
        console.log(`Department: ${entry.name}`);
        const dept = args.dryRun ? null : await findOrCreateDepartment(entry.name);
        await walk(fullPath, depth + 1, { ...context, departmentId: dept?.id ?? null, categoryId: null }, args);
      } else if (depth === 1) {
        console.log(` Category: ${entry.name}`);
        const cat = args.dryRun ? null : await findOrCreateCategory(entry.name);
        await walk(fullPath, depth + 1, { ...context, categoryId: cat?.id ?? null }, args);
      } else {
        // Deeper nesting: keep same department/category context, just recurse
        await walk(fullPath, depth + 1, context, args);
      }
    } else if (entry.isFile()) {
      await importFile({
        filePath: fullPath,
        departmentId: context.departmentId,
        categoryId: context.categoryId,
        uploaderId: context.uploaderId,
        publish: args.publish,
        dryRun: args.dryRun,
      });
    }
  }
}

async function main() {
  const args = parseArgs();

  const uploader = await prisma.user.findUnique({ where: { email: args.uploaderEmail.toLowerCase() } });
  if (!uploader) {
    console.error(`No user found with email ${args.uploaderEmail}. Create the user first (see seed.ts or the Users admin page).`);
    process.exit(1);
  }

  console.log(`\n📦 Bulk importing from: ${args.rootPath}`);
  console.log(`   Attributed to: ${uploader.email}`);
  console.log(`   Mode: ${args.publish ? 'PUBLISH immediately' : 'Import as DRAFT'}${args.dryRun ? ' — DRY RUN' : ''}\n`);

  await walk(args.rootPath, 0, { departmentId: null, categoryId: null, uploaderId: uploader.id }, args);

  console.log('\n✅ Bulk import complete.');
  if (!args.publish && !args.dryRun) {
    console.log('   All documents were imported as DRAFT — review and publish them from the admin dashboard.');
  }
}

main()
  .catch((err) => {
    console.error('Bulk import failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
