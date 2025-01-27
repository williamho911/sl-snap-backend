// import { Global, Module, Scope } from '@nestjs/common';
// import { REQUEST } from '@nestjs/core';
//
// import { CONNECTION } from './tenancy.symbol.ts';
// import { getTenantConnection } from './tenancy.utils.ts';
//
// const connectionFactory = {
//   provide: CONNECTION,
//   scope: Scope.REQUEST,
//   useFactory: async (request: Request | any) => {
//     const { tenantId } = request;
//
//     if (tenantId) {
//       const connection = await getTenantConnection(tenantId);
//
//       const queryRunner = await connection.createQueryRunner();
//       await queryRunner.connect();
//
//       return queryRunner.manager;
//     }
//
//     return null;
//   },
//   inject: [REQUEST],
// };
//
// @Global()
// @Module({
//   providers: [connectionFactory],
//   exports: [CONNECTION],
// })
// export class TenancyModule {}
