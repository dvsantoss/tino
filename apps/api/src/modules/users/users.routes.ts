import { Router } from 'express';

import { getMe } from '@modules/users/users.controller.js';

export const usersRouter = Router();

usersRouter.get('/me', getMe);
