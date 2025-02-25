import { Injectable } from '@nestjs/common';
import Redis from 'ioredis';
import { InjectRedis } from '@liaoliaots/nestjs-redis';
import { CannotSaveDataException, NoDataFoundException } from './redis.error';

@Injectable()
export class RedisService {
  constructor(@InjectRedis('default') readonly client: Redis) {}

  async get<T = string>(key: string): Promise<T> {
    const result = await this.client.get(key);

    if (!result) {
      throw new NoDataFoundException();
    }

    return JSON.parse(result);
  }

  async getOrUndefined<T = string>(key: string): Promise<T | undefined> {
    const result = await this.client.get(key);

    if (!result) {
      return undefined;
    }

    return JSON.parse(result);
  }

  async getOrUndefinedWithTTL<T = string>(
    key: string,
  ): Promise<{ data: T; ttl: number } | undefined> {
    const [result, ttl] = await Promise.all([
      this.client.get(key),
      this.client.ttl(key),
    ]);

    if (!result) {
      return undefined;
    }

    return { data: JSON.parse(result) as T, ttl };
  }

  async set(key: string, value: any, ttl?: number) {
    const strValue = JSON.stringify(value);

    try {
      if (!ttl || ttl <= 0) {
        await this.client.set(key, strValue);
      } else {
        await this.client.setex(key, ttl, strValue);
      }
    } catch {
      throw new CannotSaveDataException();
    }
  }

  async del(key: string) {
    await this.client.del(key);
  }

  ping(message: string): Promise<string> {
    return this.client.ping(message);
  }

  async validateToken(key: string, value: string): Promise<boolean> {
    const storedValue = await this.client.get(key);
    return storedValue === `"${value}"`;
  }
}
