import { Router } from 'express';

import { postRegister } from '@modules/auth/auth.controller.js';
import { registerSchema } from '@modules/auth/auth.schema.js';
import { validate } from '@shared/middlewares/validate.js';

export const authRouter = Router();

authRouter.post('/auth/register', validate({ body: registerSchema }), postRegister);
