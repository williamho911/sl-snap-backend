import { Logger } from '@nestjs/common';

import { StandaloneTasksModule } from './standalone-task.module';
import { CommandFactory } from 'nest-commander';

async function bootstrap() {
  const logger = new Logger();

  // If you have trouble using command with named parameters (aka options), see
  // this issue: https://github.com/jmcdo29/nest-commander/issues/559
  await CommandFactory.run(StandaloneTasksModule, {
    logger,
    errorHandler: (error) => {
      logger.error(error.message, error.stack);

      process.exit(1);
    },
    serviceErrorHandler: (error) => {
      logger.error(error.message, error.stack);

      process.exit(1);
    },
  });
}
void bootstrap();
