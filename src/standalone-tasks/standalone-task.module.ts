import { Module } from '@nestjs/common';
import { SeedCommand } from './commands/seed.command';
import { SeedLLMCommand } from './commands/seed-llm.command';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SeedModule } from './seed.module';
import connectionConfig from '../connection';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      useFactory: () => {
        return connectionConfig;
      },
    }),
    SeedModule,
  ],
  providers: [SeedCommand, SeedLLMCommand],
  exports: [],
})
export class StandaloneTasksModule {}
