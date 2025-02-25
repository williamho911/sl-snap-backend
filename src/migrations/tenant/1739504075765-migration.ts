import { MigrationInterface, QueryRunner } from 'typeorm';
import { PostgresConnectionOptions } from 'typeorm/driver/postgres/PostgresConnectionOptions';

export class Migration1739504075765 implements MigrationInterface {
  name = 'Migration1739504075765';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const { schema } = queryRunner.connection
      .options as PostgresConnectionOptions;
    await queryRunner.query(
      `CREATE TABLE "${schema}"."user_invites" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "is_active" boolean NOT NULL DEFAULT true, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP, "user_id" uuid NOT NULL, "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL, "is_used" boolean NOT NULL DEFAULT false, CONSTRAINT "REL_d2cbcf61d82605830d526e47fd" UNIQUE ("user_id"), CONSTRAINT "PK_32ea679531e84878e97446e8d3f" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_d2cbcf61d82605830d526e47fd" ON "${schema}"."user_invites" ("user_id") `,
    );
    await queryRunner.query(
      `ALTER TABLE "${schema}"."user_invites" ADD CONSTRAINT "FK_d2cbcf61d82605830d526e47fdd" FOREIGN KEY ("user_id") REFERENCES "${schema}"."users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const { schema } = queryRunner.connection
      .options as PostgresConnectionOptions;
    await queryRunner.query(
      `ALTER TABLE "${schema}"."user_invites" DROP CONSTRAINT "FK_d2cbcf61d82605830d526e47fdd"`,
    );
    await queryRunner.query(
      `DROP INDEX "${schema}"."IDX_d2cbcf61d82605830d526e47fd"`,
    );
    await queryRunner.query(`DROP TABLE "${schema}"."user_invites"`);
  }
}
