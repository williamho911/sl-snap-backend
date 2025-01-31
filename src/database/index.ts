import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import connectionConfig from '../connection';

@Module({
  imports: [TypeOrmModule.forRoot(connectionConfig)],
  exports: [TypeOrmModule],
})
export class DatabaseModule {}
