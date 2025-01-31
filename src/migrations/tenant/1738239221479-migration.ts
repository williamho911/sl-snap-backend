import { MigrationInterface, QueryRunner } from 'typeorm';
import { PostgresConnectionOptions } from 'typeorm/driver/postgres/PostgresConnectionOptions';

export class Migration1738239221479 implements MigrationInterface {
  name = 'Migration1738239221479';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const { schema } = queryRunner.connection
      .options as PostgresConnectionOptions;
    await queryRunner.query(
      `CREATE TYPE "${schema}"."users_role_enum" AS ENUM('superuser', 'admin', 'user_admin', 'user')`,
    );
    await queryRunner.query(
      `CREATE TABLE "${schema}"."users" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "is_active" boolean NOT NULL DEFAULT true, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP, "name" character varying(100), "email" citext NOT NULL, "hashed_password" character varying, "password_expire_date" TIMESTAMP, "is_email_confirmed" boolean NOT NULL DEFAULT false, "role" "${schema}"."users_role_enum" NOT NULL DEFAULT 'user', CONSTRAINT "email_check" CHECK (email ~* '^[a-zA-Z0-9._%-]+@[a-zA-Z0-9.-]+[.][a-zA-Z]{2,}$'), CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "email_unique_index" ON "${schema}"."users" ("email") WHERE email IS NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const { schema } = queryRunner.connection
      .options as PostgresConnectionOptions;
    await queryRunner.query(`DROP INDEX "${schema}"."email_unique_index"`);
    await queryRunner.query(`DROP TABLE "${schema}"."users"`);
    await queryRunner.query(`DROP TYPE "${schema}"."users_role_enum"`);
  }
}
