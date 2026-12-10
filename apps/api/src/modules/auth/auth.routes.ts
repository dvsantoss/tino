import { Router } from 'express';

import { getMe, postLogin, postLogout, postRegister } from '@modules/auth/auth.controller.js';
import { clearSessionCookie } from '@modules/auth/auth.cookie.js';
import { loginSchema, registerSchema } from '@modules/auth/auth.schema.js';
import { authGuard } from '@shared/middlewares/auth-guard.js';
import { authenticate } from '@shared/middlewares/authenticate.js';
import { validate } from '@shared/middlewares/validate.js';

export const authRouter = Router();

authRouter.post('/auth/register', validate({ body: registerSchema }), postRegister);
authRouter.post('/auth/login', validate({ body: loginSchema }), postLogin);
authRouter.post('/auth/logout', clearSessionCookie, authGuard, postLogout);
authRouter.get('/auth/me', authenticate, getMe);
