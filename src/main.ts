import { NestFactory, Reflector } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { ExpressAdapter } from '@nestjs/platform-express';
import { initializeTransactionalContext } from 'typeorm-transactional';
import { AppModule } from './app.module';
import { SharedModule } from './shared/shared.module';
import { ApiConfigService } from './shared/services/api-config.service';
import { setupSwagger } from './setup-swagger';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import { json, urlencoded } from 'express';
import { MulterExceptionFilter } from './filters/multer-exception.filter';
import {
  ClassSerializerInterceptor,
  HttpStatus,
  UnprocessableEntityException,
  ValidationPipe,
} from '@nestjs/common';
import { TenantInterceptor } from './interceptors/tenant-interceptor.service';
// import { QueryFailedFilter } from './filters/query-failed.filter';
// import { HttpExceptionFilter } from './filters/bad-request.filter';

import moment from 'moment';
import 'moment-timezone';
import { closeAllConnections } from './modules/tenancy/tenancy.utils';

// Force node-postgres to parse "timestamp without time zone" as UTC
// so the process TZ setting doesn't shift stored UTC values.
import pgTypes from 'pg-types';
pgTypes.setTypeParser(1114, (str: string) => new Date(str + 'Z'));

export async function bootstrap(): Promise<NestExpressApplication> {
  const timezone = process.env.TZ || 'Asia/Hong_Kong';
  moment.tz.setDefault(timezone);

  initializeTransactionalContext();
  const app = await NestFactory.create<NestExpressApplication>(
    AppModule,
    new ExpressAdapter(),
    {
      cors: true,
    },
  );

  app.enable('trust proxy'); // only if you're behind a reverse proxy (Heroku, Bluemix, AWS ELB, Nginx, etc)

  // Configure body parser limits to handle larger payloads
  app.use(json({ limit: '50mb' }));
  app.use(urlencoded({ limit: '50mb', extended: true }));

  app.use(helmet());
  app.use(compression());
  app.use(morgan('combined'));
  app.enableVersioning();

  const reflector = app.get(Reflector);

  // app.useGlobalFilters(
  //   new HttpExceptionFilter(reflector),
  //   new QueryFailedFilter(reflector),
  // );

  app.useGlobalFilters(new MulterExceptionFilter());

  app.useGlobalInterceptors(
    new ClassSerializerInterceptor(reflector),
    new TenantInterceptor(),
  );

  app.useGlobalPipes(
    new ValidationPipe({
      errorHttpStatusCode: HttpStatus.UNPROCESSABLE_ENTITY,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
      dismissDefaultMessages: true,
      exceptionFactory: (errors) => new UnprocessableEntityException(errors),
    }),
  );

  const configService = app.select(SharedModule).get(ApiConfigService);

  if (configService.documentationEnabled) {
    setupSwagger(app);
  }

  // Starts listening for shutdown hooks
  if (configService.isProduction) {
    app.enableShutdownHooks();
  }

  const port = configService.appConfig.port;
  await app.listen(port);

  console.info(`server running on ${await app.getUrl()}`);
  console.log(`Timezone set to: ${moment.tz.guess()}`);
  console.log(
    `Current time in ${timezone}: ${moment().format('YYYY-MM-DD HH:mm:ss')}`,
  );
  console.log('new date', new Date());

  // Graceful shutdown handlers
  const gracefulShutdown = async (signal: string) => {
    console.log(`\n${signal} signal received: closing HTTP server and database connections...`);

    try {
      // Stop accepting new requests
      await app.close();
      console.log('HTTP server closed');

      // Close all database connections
      await closeAllConnections();
      console.log('Database connections closed');

      console.log('Graceful shutdown completed');
      process.exit(0);
    } catch (error) {
      console.error('Error during graceful shutdown:', error);
      process.exit(1);
    }
  };

  // Handle shutdown signals
  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
  process.on('SIGINT', () => gracefulShutdown('SIGINT'));

  // Handle uncaught errors
  process.on('unhandledRejection', (reason, promise) => {
    console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  });

  process.on('uncaughtException', (error) => {
    console.error('Uncaught Exception:', error);
    gracefulShutdown('UNCAUGHT_EXCEPTION');
  });

  return app;
}

void bootstrap();
