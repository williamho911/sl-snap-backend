import { Request } from 'express';
import { User } from '../../modules/tenant/user/entities/user-otp.entity';

// Local Strategy schema
export interface LocalRequest extends Request {
  user: LocalSigninBody;
}

export class LocalSigninBody {
  currentUser?: User;
  accessToken!: string;
}
