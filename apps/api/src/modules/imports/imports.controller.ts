import type { Request, Response } from 'express';

import type {
  CheckDuplicatesInput,
  CreateImportInput,
  ImportParams,
} from '@modules/imports/imports.schema.js';
import {
  checkDuplicates,
  createImport,
  getImportBatch,
  undoImport,
} from '@modules/imports/imports.service.js';

export async function postDuplicates(
  req: Request<object, unknown, CheckDuplicatesInput>,
  res: Response,
) {
  res.status(200).json(await checkDuplicates(req.userId, req.body));
}

export async function postImport(req: Request<object, unknown, CreateImportInput>, res: Response) {
  res.status(201).json(await createImport(req.userId, req.body));
}

export async function getImport(req: Request<ImportParams>, res: Response) {
  res.status(200).json(await getImportBatch(req.userId, req.params.id));
}

export async function removeImport(req: Request<ImportParams>, res: Response) {
  res.status(200).json(await undoImport(req.userId, req.params.id));
}
