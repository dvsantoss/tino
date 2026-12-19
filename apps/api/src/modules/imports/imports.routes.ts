import { Router } from 'express';

import {
  getImport,
  postDuplicates,
  postImport,
  removeImport,
} from '@modules/imports/imports.controller.js';
import {
  checkDuplicatesSchema,
  createImportSchema,
  importParamsSchema,
} from '@modules/imports/imports.schema.js';
import { authenticate } from '@shared/middlewares/authenticate.js';
import { validate } from '@shared/middlewares/validate.js';

export const importsRouter = Router();

// Antes de /imports/:id, para "duplicates" não ser lido como id
importsRouter.post(
  '/imports/duplicates',
  authenticate,
  validate({ body: checkDuplicatesSchema }),
  postDuplicates,
);

importsRouter.post('/imports', authenticate, validate({ body: createImportSchema }), postImport);

importsRouter.get(
  '/imports/:id',
  authenticate,
  validate({ params: importParamsSchema }),
  getImport,
);

importsRouter.delete(
  '/imports/:id',
  authenticate,
  validate({ params: importParamsSchema }),
  removeImport,
);
