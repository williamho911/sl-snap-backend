import { RoleName } from '../../modules/tenant/user/users.constant';

export interface ActiveUserData {
  id: string;
  email: string;
  role: RoleName;
  tenantName: string;
  tokenId: string;
}
