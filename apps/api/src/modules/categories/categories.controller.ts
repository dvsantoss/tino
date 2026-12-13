import type { Request, Response } from 'express';

import {
  deleteCategoryQuerySchema,
  type CategoryParams,
  type CreateCategoryInput,
  type UpdateCategoryInput,
} from '@modules/categories/categories.schema.js';
import { getCategoryDetail } from '@modules/categories/categories.detail.js';
import {
  createCategory,
  deleteCategory,
  listCategories,
  updateCategory,
} from '@modules/categories/categories.service.js';
import { ValidationError } from '@shared/errors/http-error.js';

// Corpo e parâmetros chegam validados pelo validate da rota
type CategoryRequest<Body = unknown> = Request<CategoryParams, unknown, Body>;

export async function getCategories(req: Request, res: Response) {
  res.status(200).json(await listCategories(req.userId));
}

export async function getDetail(req: CategoryRequest, res: Response) {
  res.status(200).json(await getCategoryDetail(req.userId, req.params.id));
}

export async function postCategory(
  req: Request<object, unknown, CreateCategoryInput>,
  res: Response,
) {
  res.status(201).json(await createCategory(req.userId, req.body));
}

export async function patchCategory(req: CategoryRequest<UpdateCategoryInput>, res: Response) {
  res.status(200).json(await updateCategory(req.userId, req.params.id, req.body));
}

export async function removeCategory(req: CategoryRequest, res: Response) {
  // O Express 5 não deixa trocar req.query, então a query é validada aqui
  const query = deleteCategoryQuerySchema.safeParse(req.query);
  if (!query.success)
    throw new ValidationError(query.error.issues[0]?.message ?? 'Dados inválidos.');

  await deleteCategory(req.userId, req.params.id, query.data.moveTo);
  res.status(204).end();
}
