import { Router } from 'express';
import { requireAuth, requireRole, optionalAuth } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { upload } from '../middleware/upload.middleware';
import {
  createDocumentSchema,
  updateDocumentSchema,
  documentIdParamSchema,
  searchDocumentsSchema,
  uploadVersionSchema,
} from '../utils/validators/document.validators';
import {
  createDocument,
  listDocuments,
  getDocument,
  updateDocument,
  publishDocument,
  archiveDocument,
  restoreDocument,
  deleteDocument,
  uploadNewVersion,
  listVersions,
  rollbackVersion,
  trackDownload,
} from '../controllers/document.controller';

const router = Router();

const EDITOR_ROLES = ['SUPER_ADMIN', 'DEPARTMENT_ADMIN', 'FACULTY'] as const;
const ADMIN_ROLES = ['SUPER_ADMIN', 'DEPARTMENT_ADMIN'] as const;

router.get('/', requireAuth, validate(searchDocumentsSchema), listDocuments);
router.get('/:id', optionalAuth, getDocument);

router.post(
  '/',
  requireAuth,
  requireRole(...EDITOR_ROLES),
  upload.single('file'),
  validate(createDocumentSchema),
  createDocument
);

router.patch(
  '/:id',
  requireAuth,
  requireRole(...EDITOR_ROLES),
  validate(updateDocumentSchema),
  updateDocument
);

router.post('/:id/publish', requireAuth, requireRole(...ADMIN_ROLES), validate(documentIdParamSchema), publishDocument);
router.post('/:id/archive', requireAuth, requireRole(...ADMIN_ROLES), validate(documentIdParamSchema), archiveDocument);
router.post('/:id/restore', requireAuth, requireRole(...ADMIN_ROLES), validate(documentIdParamSchema), restoreDocument);
router.delete('/:id', requireAuth, requireRole('SUPER_ADMIN'), validate(documentIdParamSchema), deleteDocument);

router.post(
  '/:id/versions',
  requireAuth,
  requireRole(...EDITOR_ROLES),
  upload.single('file'),
  validate(uploadVersionSchema),
  uploadNewVersion
);
router.get('/:id/versions', requireAuth, validate(documentIdParamSchema), listVersions);
router.post('/:id/versions/:versionId/rollback', requireAuth, requireRole(...ADMIN_ROLES), rollbackVersion);

router.post('/:id/download', requireAuth, validate(documentIdParamSchema), trackDownload);

export default router;
