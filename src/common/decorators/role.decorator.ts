import { roleGuardKey } from '../constants';
import { SetMetadata } from '@nestjs/common';
import { RoleName } from '../../modules/tenant/user/users.constant';

export const Roles = (...roles: RoleName[]) => SetMetadata(roleGuardKey, roles);
