import { Module } from '@nestjs/common';
import { SeedCommand } from './commands/seed.command';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SeedModule } from './seed.module';
import connectionConfig from '../connection';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      useFactory: async () => {
        return connectionConfig;
      },
    }),
    SeedModule,
  ],
  providers: [SeedCommand],
  exports: [],
})
export class StandaloneTasksModule {}
