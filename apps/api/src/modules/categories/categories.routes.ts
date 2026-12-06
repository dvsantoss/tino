import { Router } from 'express';

import {
  getCategories,
  patchCategory,
  postCategory,
  removeCategory,
} from '@modules/categories/categories.controller.js';
import {
  categoryParamsSchema,
  createCategorySchema,
  updateCategorySchema,
} from '@modules/categories/categories.schema.js';
import { validate } from '@shared/middlewares/validate.js';

export const categoriesRouter = Router();

categoriesRouter.get('/categories', getCategories);
categoriesRouter.post('/categories', validate({ body: createCategorySchema }), postCategory);
categoriesRouter.patch(
  '/categories/:id',
  validate({ params: categoryParamsSchema, body: updateCategorySchema }),
  patchCategory,
);
categoriesRouter.delete(
  '/categories/:id',
  validate({ params: categoryParamsSchema }),
  removeCategory,
);
