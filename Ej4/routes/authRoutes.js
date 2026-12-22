import { Router } from 'express';
export const router = Router();

import {login, registro, googleSignin, configGoogle} from '../controllers/authController.js';

router.post('/login', login);
router.post('/registro', registro);


router.get('/google/config', configGoogle);
router.post('/google', googleSignin);
