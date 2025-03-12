import { ClsServiceManager } from 'nestjs-cls';

// import type { LanguageCode } from '../constants/language-code';
// import type { UserEntity } from '../modules_legacy/user/user.entity.ts';

export class ContextProvider {
  private static readonly nameSpace = 'request';

  private static readonly tenantNameSpace = 'tenant_namespace';

  private static readonly languageKey = 'language_key';

  // private static readonly subDomain = 'sub_domain';

  private static get<T>(key: string) {
    const store = ClsServiceManager.getClsService();

    return store.get<T>(ContextProvider.getKeyWithNamespace(key));
  }

  private static set(key: string, value: any): void {
    const store = ClsServiceManager.getClsService();

    store.set(ContextProvider.getKeyWithNamespace(key), value);
  }

  private static getKeyWithNamespace(key: string): string {
    return `${ContextProvider.nameSpace}.${key}`;
  }

  // static setAuthUser(user: UserEntity): void {
  //   ContextProvider.set(ContextProvider.authUserKey, user);
  // }

  static setLanguage(language: string): void {
    ContextProvider.set(ContextProvider.languageKey, language);
  }

  static setTenantNameSpace(name: string): void {
    ContextProvider.set(this.tenantNameSpace, name);
  }

  static getTenantNameSpace() {
    return ContextProvider.get<string>(this.tenantNameSpace);
  }

  static isCMRSTenant() {
    return this.getTenantNameSpace() === 'cmrs';
  }
}
