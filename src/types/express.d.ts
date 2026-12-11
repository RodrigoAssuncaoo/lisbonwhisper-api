import { AuthTokenPayload } from '../utils/jwt';

/**
 * Extensão de tipos do Express para incluir `req.user` após o middleware `requireAuth`.
 */
declare global {
    namespace Express {
        interface Request {
            user?: AuthTokenPayload;
        }
    }
}
