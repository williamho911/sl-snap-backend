import { Inject, Injectable } from '@nestjs/common';
import { Connection, Repository } from 'typeorm';

import { CONNECTION } from '../../tenancy/tenancy.symbols';
import { User } from './entities/user.entity';
import { UserNotFoundException } from '../../../exceptions/user-not-found.exception';

@Injectable()
export class UsersService {
  private readonly usersRepository: Repository<User>;

  constructor(@Inject(CONNECTION) connection: Connection) {
    this.usersRepository = connection.getRepository(User);
  }

  async findAll(): Promise<User[]> {
    return this.usersRepository.find();
  }

  async findOneByEmailOrFail(email: string): Promise<User> {
    const item = await this.usersRepository.findOne({
      where: {
        email,
      },
    });

    if (item) {
      return item;
    }

    throw new UserNotFoundException();
  }
}
