import {
  Injectable,
  Logger,
  OnModuleInit,
  OnModuleDestroy,
} from '@nestjs/common';
import Redis from 'ioredis';
import { ApiConfigService } from '../shared/services/api-config.service';
import { getPublicConnection } from '../modules/tenancy/tenancy.utils';
import { Subscription } from '../modules/public/tenants/tenant.entity';

const STREAM_KEY = 'classification:token_deduction';
const CONSUMER_GROUP = 'token-deduction-group';
const CONSUMER_NAME = 'backend-1';
const POLL_BLOCK_MS = 5000;
const PROCESSED_SET_KEY = 'token_deduction:processed_jobs';
const PROCESSED_TTL = 86400 * 7; // 7 days

@Injectable()
export class TokenDeductionConsumerService
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(TokenDeductionConsumerService.name);
  private redis!: Redis;
  private running = false;

  constructor(private configService: ApiConfigService) {}

  async onModuleInit() {
    const { redis, redisTlsConnectionEnabled } =
      this.configService.getRedisConfig();

    // Connect to Redis DB 7 (classifier streams DB)
    this.redis = new Redis({
      host: redis.host,
      port: redis.port,
      password: redis.password,
      db: 7,
      maxRetriesPerRequest: null,
      tls: redisTlsConnectionEnabled
        ? { host: redis.host, port: redis.port }
        : undefined,
    });

    // Create consumer group (idempotent — ignores if already exists)
    try {
      await this.redis.xgroup(
        'CREATE',
        STREAM_KEY,
        CONSUMER_GROUP,
        '0',
        'MKSTREAM',
      );
      this.logger.log(`Created consumer group: ${CONSUMER_GROUP}`);
    } catch (err: any) {
      if (err.message?.includes('BUSYGROUP')) {
        this.logger.log(`Consumer group already exists: ${CONSUMER_GROUP}`);
      } else {
        this.logger.error('Failed to create consumer group:', err);
      }
    }

    this.running = true;
    this.startConsuming();
  }

  async onModuleDestroy() {
    this.running = false;
    if (this.redis) {
      await this.redis.quit();
    }
  }

  private async startConsuming() {
    this.logger.log('Token deduction consumer started');

    // First, process any pending (unACKed) messages from previous runs
    await this.processPending();

    while (this.running) {
      try {
        const results = await this.redis.xreadgroup(
          'GROUP',
          CONSUMER_GROUP,
          CONSUMER_NAME,
          'COUNT',
          '10',
          'BLOCK',
          String(POLL_BLOCK_MS),
          'STREAMS',
          STREAM_KEY,
          '>',
        ) as [string, [string, string[]][]][] | null;

        if (!results || results.length === 0) continue;

        for (const [, messages] of results) {
          for (const [messageId, fields] of messages) {
            await this.processMessage(messageId, fields);
          }
        }
      } catch (err) {
        if (this.running) {
          this.logger.error('Consumer error:', err);
          // Wait before retrying
          await new Promise((resolve) => setTimeout(resolve, 3000));
        }
      }
    }
  }

  private async processPending() {
    try {
      const results = await this.redis.xreadgroup(
        'GROUP',
        CONSUMER_GROUP,
        CONSUMER_NAME,
        'COUNT',
        '100',
        'STREAMS',
        STREAM_KEY,
        '0', // '0' reads pending messages
      ) as [string, [string, string[]][]][] | null;

      if (!results || results.length === 0) return;

      for (const [, messages] of results) {
        for (const [messageId, fields] of messages) {
          if (fields && fields.length > 0) {
            await this.processMessage(messageId, fields);
          }
        }
      }
    } catch (err) {
      this.logger.error('Error processing pending messages:', err);
    }
  }

  private async processMessage(messageId: string, fields: string[]) {
    // Parse fields array into key-value pairs
    const data: Record<string, string> = {};
    for (let i = 0; i < fields.length; i += 2) {
      const key = fields[i];
      if (key !== undefined) {
        data[key] = fields[i + 1] ?? '';
      }
    }

    const jobId = data.job_id || '';
    const subscriptionId = data.subscription_id || '';
    const inputTokens = parseInt(data.input_tokens || '0', 10);
    const outputTokens = parseInt(data.output_tokens || '0', 10);

    this.logger.log(
      `Processing token deduction: job=${jobId}, subscription=${subscriptionId}, ` +
        `input=${inputTokens}, output=${outputTokens}`,
    );

    // Idempotency check — skip if already processed
    const alreadyProcessed = await this.redis.sismember(
      PROCESSED_SET_KEY,
      jobId,
    );
    if (alreadyProcessed) {
      this.logger.log(`Job ${jobId} already processed, skipping`);
      await this.redis.xack(STREAM_KEY, CONSUMER_GROUP, messageId);
      return;
    }

    if (!subscriptionId || (!inputTokens && !outputTokens)) {
      this.logger.warn(
        `Skipping deduction for job ${jobId}: missing subscription_id or zero tokens`,
      );
      await this.redis.xack(STREAM_KEY, CONSUMER_GROUP, messageId);
      return;
    }

    try {
      const conn = await getPublicConnection();
      const subscriptionRepo = conn.getRepository(Subscription);

      const subscription = await subscriptionRepo.findOne({
        where: { id: subscriptionId },
      });

      if (!subscription) {
        this.logger.warn(
          `No subscription found for id=${subscriptionId}, job=${jobId}`,
        );
        await this.redis.xack(STREAM_KEY, CONSUMER_GROUP, messageId);
        return;
      }

      const cost =
        outputTokens * subscription.outputCost +
        inputTokens * subscription.inputCost;

      // Mark as processed BEFORE DB write to prevent double-deduction on crash
      await this.redis.sadd(PROCESSED_SET_KEY, jobId);
      await this.redis.expire(PROCESSED_SET_KEY, PROCESSED_TTL);

      // Always update token counts (tracking), deduct credits separately
      await subscriptionRepo
        .createQueryBuilder()
        .update(Subscription)
        .set({
          classifierInputTokens: () =>
            '"classifier_input_tokens" + :inputTokens',
          classifierOutputTokens: () =>
            '"classifier_output_tokens" + :outputTokens',
        })
        .where('id = :id', {
          id: subscription.id,
          inputTokens,
          outputTokens,
        })
        .execute();

      // Deduct from credit quota if sufficient balance
      if (cost > 0) {
        const deductResult = await subscriptionRepo
          .createQueryBuilder()
          .update(Subscription)
          .set({
            creditQuota: () => '"credit_quota" - :cost',
          })
          .where('id = :id AND "credit_quota" >= :cost', {
            id: subscription.id,
            cost,
          })
          .execute();

        if (deductResult.affected === 0) {
          this.logger.warn(
            `Insufficient credits for job ${jobId}: cost=${cost}, available=${subscription.creditQuota}`,
          );
        }
      }

      this.logger.log(
        `Deducted classifier tokens for job ${jobId}: ` +
          `input=${inputTokens}, output=${outputTokens}, cost=${cost}`,
      );

      // ACK and remove from stream
      await this.redis.xack(STREAM_KEY, CONSUMER_GROUP, messageId);
      await this.redis.xdel(STREAM_KEY, messageId);
    } catch (err) {
      this.logger.error(
        `Failed to process token deduction for job ${jobId}:`,
        err,
      );
      // Don't ACK — message stays pending for retry
    }
  }
}
