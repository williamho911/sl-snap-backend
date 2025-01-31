// import type { PipeTransform } from '@nestjs/common';
// import {
//   applyDecorators,
//   Param,
//   ParseUUIDPipe,
//   UseGuards,
//   UseInterceptors,
// } from '@nestjs/common';
// import type { Type } from '@nestjs/common/interfaces';
// import { ApiBearerAuth, ApiUnauthorizedResponse } from '@nestjs/swagger';
//
// import type { RoleType } from '../constants/role-type.ts';
// import {Roles} from "./roles.decorator";
// import {AuthGuard} from "@nestjs/passport";
//
// export function Auth(
//   roles: RoleType[] = [],
//   options?: Partial<{ public: boolean }>,
// ): MethodDecorator {
//   const isPublicRoute = options?.public;
//
//   return applyDecorators(
//     Roles(roles),
//     UseGuards(AuthGuard({ public: isPublicRoute }), RolesGuard),
//     ApiBearerAuth(),
//     UseInterceptors(AuthUserInterceptor),
//     ApiUnauthorizedResponse({ description: 'Unauthorized' }),
//     PublicRoute(isPublicRoute),
//   );
// }
//
// export function UUIDParam(
//   property: string,
//   ...pipes: Array<Type<PipeTransform> | PipeTransform>
// ): ParameterDecorator {
//   return Param(property, new ParseUUIDPipe({ version: '4' }), ...pipes);
// }
