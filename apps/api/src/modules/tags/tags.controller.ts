import type { Request, Response } from 'express';

import type { RenameTagInput, TagParams } from '@modules/tags/tags.schema.js';
import { deleteTag, listTags, renameTag } from '@modules/tags/tags.service.js';

// Corpo e parâmetros chegam validados pelo validate da rota
type TagRequest<Body = unknown> = Request<TagParams, unknown, Body>;

export async function getTags(req: Request, res: Response) {
  res.status(200).json(await listTags(req.userId));
}

export async function putTag(req: TagRequest<RenameTagInput>, res: Response) {
  res.status(200).json(await renameTag(req.userId, req.params.id, req.body.name));
}

export async function removeTag(req: TagRequest, res: Response) {
  await deleteTag(req.userId, req.params.id);
  res.status(204).end();
}
