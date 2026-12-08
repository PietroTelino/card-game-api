import { Router } from 'express';
import { authMiddleware } from '../auth/auth.middleware';
import { getCollection, openPack } from './collection.service';

export const collectionRouter = Router();
collectionRouter.use(authMiddleware);
collectionRouter.get('/', async (req, res) => { res.json(await getCollection(req.user!.id)); });
collectionRouter.post('/packs', async (req, res) => { res.json(await openPack(req.user!.id, req.body?.currency)); });
