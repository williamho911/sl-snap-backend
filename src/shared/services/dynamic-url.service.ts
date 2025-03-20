import { Injectable } from '@nestjs/common';
import { ApiConfigService } from './api-config.service';

@Injectable()
export class DynamicUrlService {
  constructor(private readonly config: ApiConfigService) {}

  getEmailVerificationUrl(token: string, tenantNamespace: string) {
    const { appUrl } = this.config.appConfig;

    const baseUrl = appUrl.replace('{*}', tenantNamespace);
    const searchParams = new URLSearchParams();
    searchParams.append('token', token);

    return `${baseUrl}/verify-email?${searchParams.toString()}`;
  }

  getTenantSignInUrl(tenantNamespace: string) {
    const { appUrl } = this.config.appConfig;

    const baseUrl = appUrl.replace('{*}', tenantNamespace);
    return `${baseUrl}/sign-in`;
  }
}
