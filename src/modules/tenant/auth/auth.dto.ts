import { RoleName } from '../user/users.constant';
import { User } from '../user/entities/user-otp.entity';

export class RegisterUserBody {}

export class JwtBody {
  info: User;
  accessToken: string;
  claim: JwtClaim;
}

// See: https://datatracker.ietf.org/doc/html/rfc7519#section-4.1
export class JwtClaim {
  sub: string;
  email: string;
  role: RoleName;
  name?: string;
  iat?: number;
  exp?: number;
}
