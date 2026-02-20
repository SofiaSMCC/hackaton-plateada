import { Router } from 'express';
import { UserController } from '../controllers/user.controller.js';
import { authMiddleware } from '../middlewares/auth.middleware.js';

const router = Router();

router.use(authMiddleware);

router.get('/', UserController.getAll);    
router.get('/full/:dni', UserController.getFullProfile);
router.get('/:id', UserController.getById);   
router.put('/:id', UserController.update);    
router.delete('/:id', UserController.delete);   

export default router;