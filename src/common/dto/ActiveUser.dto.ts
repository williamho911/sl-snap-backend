import { RoleName } from '../../modules/tenant/user/users.constant';

export type ActiveUserDto = {
  id: string;
  email: string;
  role: RoleName;
  tenantName: string;
  tokenId: string;
  iat: number;
  exp: number;
};
