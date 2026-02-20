import { Router } from 'express';
import { FlightController } from '../controllers/flight.controller.js';
import { authMiddleware } from '../middlewares/auth.middleware.js';

const router = Router();

router.use(authMiddleware);

router.post('/', FlightController.save);                        
router.get('/:dni', FlightController.getByDni);                
router.delete('/:dni/:mongoId', FlightController.delete);    

export default router;