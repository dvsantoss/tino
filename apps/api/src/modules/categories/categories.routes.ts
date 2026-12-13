import { Router } from 'express';

import {
  getCategories,
  getDetail,
  patchCategory,
  postCategory,
  removeCategory,
} from '@modules/categories/categories.controller.js';
import {
  categoryParamsSchema,
  createCategorySchema,
  updateCategorySchema,
} from '@modules/categories/categories.schema.js';
import { authenticate } from '@shared/middlewares/authenticate.js';
import { validate } from '@shared/middlewares/validate.js';

export const categoriesRouter = Router();

categoriesRouter.get('/categories', authenticate, getCategories);
categoriesRouter.get(
  '/categories/:id/detail',
  authenticate,
  validate({ params: categoryParamsSchema }),
  getDetail,
);
categoriesRouter.post(
  '/categories',
  authenticate,
  validate({ body: createCategorySchema }),
  postCategory,
);
categoriesRouter.patch(
  '/categories/:id',
  authenticate,
  validate({ params: categoryParamsSchema, body: updateCategorySchema }),
  patchCategory,
);
categoriesRouter.delete(
  '/categories/:id',
  authenticate,
  validate({ params: categoryParamsSchema }),
  removeCategory,
);
