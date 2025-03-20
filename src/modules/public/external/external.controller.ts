import { Controller, Get, Query } from '@nestjs/common';
import { Public } from '../../../common/decorators/public.decorator';
import { ApiOkResponse } from '@nestjs/swagger';
import { DataSource } from 'typeorm';
import { InjectDataSource } from '@nestjs/typeorm';
import { EncryptionService } from '../../../shared/services/encryption.service';
import { User } from '../../tenant/user/entities/user-otp.entity';
import { ContextProvider } from '../../../providers/context.provider';
import {
  injectVariablesToHTMLTemplate,
  MailerService,
} from '../../../shared/services/mailer.service';
import {
  EmailSubject,
  EmailTemplate,
} from '../../../email-templates/templates';
import { DynamicUrlService } from '../../../shared/services/dynamic-url.service';

@Controller('external')
export class ExternalController {
  constructor(
    @InjectDataSource() private connection: DataSource,
    private readonly encryptionService: EncryptionService,
    private readonly dynamicUrlService: DynamicUrlService,
    private readonly mailerService: MailerService,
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

      // Send registration success email
      const variables = {
        COMPANY_NAME: payload.tenant,
        SIGN_IN_LINK: this.dynamicUrlService.getTenantSignInUrl(
          ContextProvider.getTenantNameSpace(),
        ),
        YEAR: `${new Date().getFullYear()}`,
      };

      const contentHTML = await injectVariablesToHTMLTemplate(
        EmailTemplate.RegistrationSuccess,
        variables,
      );
      await this.mailerService.sendEmail(
        payload.email,
        contentHTML,
        EmailSubject.RegistrationSuccess,
      );

      return { ...payload };
    });
  }
}
