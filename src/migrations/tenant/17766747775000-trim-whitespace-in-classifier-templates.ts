import { MigrationInterface, QueryRunner } from 'typeorm';
import { PostgresConnectionOptions } from 'typeorm/driver/postgres/PostgresConnectionOptions';

export class TrimWhitespaceInClassifierTemplates17766747775000
  implements MigrationInterface
{
  name = 'TrimWhitespaceInClassifierTemplates17766747775000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const { schema } = queryRunner.connection
      .options as PostgresConnectionOptions;

    // Backfill: strip surrounding whitespace from every config entry's `name`
    // field. Stray tabs/spaces cause OpenSearch `term` filters downstream to
    // miss cleanly-indexed rows and surface as "No data available" in the UI.
    //
    // Pass an explicit character set to btrim — the default strips ASCII
    // space only, which would leave tabs/newlines in place. The set mirrors
    // the whitespace that `String.prototype.trim()` removes at the write
    // boundary, so backfill and runtime stay consistent.
    //
    // WITH ORDINALITY + ORDER BY preserves original element order: position
    // is semantically meaningful because the generated prompts reference
    // these lists by 1-based index, and cached classifier output keys off it.
    //
    // The EXISTS guard only rewrites rows that actually need it, avoiding
    // needless I/O on tenants with clean data.
    // \x0b (vertical tab) is spelled as a hex escape because PostgreSQL
    // escape-strings do NOT recognize \v — they would treat it as a literal
    // 'v', which would strip the letter v from names like "Voice" or "Visa".
    const trimChars = String.raw`E' \t\n\r\x0b\f'`;
    for (const column of [
      'sentiment_config',
      'category_config',
      'product_config',
    ]) {
      await queryRunner.query(
        `
        UPDATE "${schema}"."classifier_templates"
        SET "${column}" = (
          SELECT json_agg(
            CASE
              WHEN elem->>'name' IS NOT NULL
                THEN jsonb_set(
                       elem::jsonb,
                       '{name}',
                       to_jsonb(btrim(elem->>'name', ${trimChars}))
                     )
              ELSE elem::jsonb
            END
            ORDER BY ord
          )::json
          FROM json_array_elements("${column}") WITH ORDINALITY AS t(elem, ord)
        )
        WHERE "${column}" IS NOT NULL
          AND EXISTS (
            SELECT 1
            FROM json_array_elements("${column}") AS e
            WHERE e->>'name' IS NOT NULL
              AND e->>'name' != btrim(e->>'name', ${trimChars})
          )
        `,
      );
    }
  }

  public async down(): Promise<void> {
    // Not reversible: we have not kept the original trailing whitespace on
    // record, and restoring it would be meaningless. This is a one-way data
    // cleanup.
  }
}
