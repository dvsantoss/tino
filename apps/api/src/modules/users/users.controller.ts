import type { Request, Response } from 'express';

import { getUserProfile } from '@modules/users/users.service.js';

export async function getMe(req: Request, res: Response) {
  res.status(200).json(await getUserProfile(req.userId));
}
