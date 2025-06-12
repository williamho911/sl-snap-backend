import { Inject, Injectable, Logger } from '@nestjs/common';
import { Connection, Repository } from 'typeorm';
import { CONNECTION } from '../../tenancy/tenancy.symbols';
import { CustomFieldEntity } from './entities/custom-field.entity';
import { CustomFieldCreateDto } from './dto/CustomFieldCreate.dto';

@Injectable()
export class CustomFieldsService {
  private logger = new Logger(CustomFieldsService.name);
  private readonly connection: Connection;
  private readonly customFieldsRepository: Repository<CustomFieldEntity>;

  constructor(@Inject(CONNECTION) connection: Connection) {
    this.connection = connection;
    this.customFieldsRepository = connection.getRepository(CustomFieldEntity);
  }

  async getPaginatedCustomFields(params: { skip: number; take: number }) {
    const { skip, take } = params;
    const [items, count] = await this.customFieldsRepository
      .createQueryBuilder('customField')
      .orderBy('customField.createdAt', 'DESC')
      .skip(skip)
      .take(take)
      .getManyAndCount();

    return { items, count };
  }

  async createCustomField(model: CustomFieldCreateDto) {
    this.logger.log('Custom Field Create Connection: ', this.connection.name);
    const { name, description } = model;
    await this.customFieldsRepository.save(
      this.customFieldsRepository.create({
        name,
        identifier: name.replace(/ /g, '_').toLowerCase(),
        description,
      }),
    );
  }
}
