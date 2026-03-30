import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddClassifierTokenTotalsToSubscriptions1774800000000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.addColumns('subscriptions', [
      new TableColumn({
        name: 'classifier_input_tokens',
        type: 'bigint',
        default: 0,
        isNullable: false,
      }),
      new TableColumn({
        name: 'classifier_output_tokens',
        type: 'bigint',
        default: 0,
        isNullable: false,
      }),
    ]);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropColumn('subscriptions', 'classifier_output_tokens');
    await queryRunner.dropColumn('subscriptions', 'classifier_input_tokens');
  }
}
