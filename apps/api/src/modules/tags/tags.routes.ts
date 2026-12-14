import { Router } from 'express';

import { getTags, putTag, removeTag } from '@modules/tags/tags.controller.js';
import { renameTagSchema, tagParamsSchema } from '@modules/tags/tags.schema.js';
import { authenticate } from '@shared/middlewares/authenticate.js';
import { validate } from '@shared/middlewares/validate.js';

export const tagsRouter = Router();

tagsRouter.get('/tags', authenticate, getTags);
tagsRouter.put(
  '/tags/:id',
  authenticate,
  validate({ params: tagParamsSchema, body: renameTagSchema }),
  putTag,
);
tagsRouter.delete('/tags/:id', authenticate, validate({ params: tagParamsSchema }), removeTag);
