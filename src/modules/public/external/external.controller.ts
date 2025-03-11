import { Controller, Get, Query } from '@nestjs/common';
import { Public } from '../../../common/decorators/public.decorator';
import { ApiOkResponse } from '@nestjs/swagger';
import { DataSource } from 'typeorm';
import { InjectDataSource } from '@nestjs/typeorm';
import { EncryptionService } from '../../../shared/services/encryption.service';
import { User } from '../../tenant/user/entities/user-otp.entity';

@Controller('external')
export class ExternalController {
  constructor(
    @InjectDataSource() private connection: DataSource,
    private readonly encryptionService: EncryptionService,
  ) {}

  @Public()
  @Get('/verify-email')
  @ApiOkResponse({ description: 'Email verification successfully' })
  async verifyEmail(@Query('token') token: string) {
    return await this.connection.transaction(async (entityManager) => {
      const data = this.encryptionService.decrypt(token);

      const payload: { email: string; tenant: string; userId: string } =
        JSON.parse(data);
      const tenantSchema = `tenant_${payload.tenant}`;

      await entityManager.query<User[]>(
        `UPDATE "${tenantSchema}".user_invites SET is_used = $1 WHERE user_id = $2`,
        [true, payload.userId],
      );

      await entityManager.query<User[]>(
        `UPDATE "${tenantSchema}".users SET is_email_confirmed = $1 WHERE email = $2`,
        [true, payload.email],
      );

      return { ...payload };
    });
  }
}
