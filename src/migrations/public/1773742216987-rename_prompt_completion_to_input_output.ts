import { MigrationInterface, QueryRunner } from 'typeorm';

export class RenamePromptCompletionToInputOutput1773742216987
  implements MigrationInterface
{
  name = 'RenamePromptCompletionToInputOutput1773742216987';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "subscription_plans" RENAME COLUMN "completion_cost" TO "output_cost"`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription_plans" RENAME COLUMN "prompt_cost" TO "input_cost"`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscriptions" RENAME COLUMN "completion_cost" TO "output_cost"`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscriptions" RENAME COLUMN "prompt_cost" TO "input_cost"`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "subscriptions" RENAME COLUMN "input_cost" TO "prompt_cost"`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscriptions" RENAME COLUMN "output_cost" TO "completion_cost"`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription_plans" RENAME COLUMN "input_cost" TO "prompt_cost"`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription_plans" RENAME COLUMN "output_cost" TO "completion_cost"`,
    );
  }
}
