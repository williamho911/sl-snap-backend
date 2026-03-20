# Secure Credit Deduction — Backend reads usage from Redis

## Context

The `PATCH /tenants/:id/credit-quota` endpoint currently accepts raw `inputTokens`/`outputTokens` from the frontend. Any authenticated user (including `RoleName.User`) can send arbitrary values and drain their tenant's credits.

The SSE stream goes **classifier → frontend directly** (via `streamCeleryResults`), so the backend never sees token usage. However, both backend and classifier **share the same Redis**. The classifier already writes the "complete" event (with usage JSON) to `query_stream:{query_id}` via `RedisStreamManager.publish_message()`. The backend can read this authoritative data.

**Solution:** Change the PATCH endpoint to accept only `queryId`. Backend reads the real usage from Redis, calculates cost, and deducts — users cannot forge token counts.

## Changes

### 1. Backend — Update DTO to accept `queryId` instead of token counts

**File:** `src/modules/public/tenants/dto/update-credit-quota.dto.ts`

```typescript
export class UpdateCreditQuotaDto {
  @IsString()
  @ApiProperty()
  queryId!: string;
}
```

### 2. Backend — Add method to read usage from Redis stream

**File:** `src/redis/redis.service.ts`

Add an `xrevrange` helper that reads the Redis stream and finds the "complete" message with usage:

```typescript
async getStreamUsage(queryId: string): Promise<{ inputTokens: number; outputTokens: number } | null> {
  const streamKey = `query_stream:${queryId}`;
  const entries = await this.client.xrevrange(streamKey, '+', '-', 'COUNT', 50);

  for (const [, fields] of entries) {
    // fields is a flat array: ['type', 'complete', 'content', '{"message":...,"usage":{...}}', ...]
    const fieldMap: Record<string, string> = {};
    for (let i = 0; i < fields.length; i += 2) {
      fieldMap[fields[i]] = fields[i + 1];
    }
    if (fieldMap.type === 'complete' && fieldMap.content) {
      try {
        const parsed = JSON.parse(fieldMap.content);
        if (parsed?.usage) {
          return {
            inputTokens: parsed.usage.input_tokens ?? 0,
            outputTokens: parsed.usage.output_tokens ?? 0,
          };
        }
      } catch { /* not JSON */ }
    }
  }
  return null;
}
```

### 3. Backend — Controller passes `queryId`

**File:** `src/modules/public/tenants/tenants.controller.ts`

```typescript
@Patch(':tenantId/credit-quota')
@Roles(RoleName.Superuser, RoleName.UserAdmin, RoleName.Admin, RoleName.User)
updateTenantCreditQuota(
  @Param('tenantId') tenantId: string,
  @Body() body: UpdateCreditQuotaDto,
) {
  return this.tenantsService.updateTenantCreditQuota(tenantId, body.queryId);
}
```

Keep `RoleName.User` — all users can trigger deduction, but they can't control the amount.

### 4. Backend — Service reads Redis and deducts

**File:** `src/modules/public/tenants/tenants.service.ts`

```typescript
async updateTenantCreditQuota(tenantId: string, queryId: string) {
  const usage = await this.redisService.getStreamUsage(queryId);
  if (!usage) {
    throw new BadRequestException('No usage data found for this query');
  }
  const tenant = await this.getTenant(tenantId);
  return this.proxyService.updateTenantCreditQuota(
    tenant.id,
    usage.inputTokens,
    usage.outputTokens,
  );
}
```

Inject `RedisService` into `TenantsService` constructor.

### 5. Backend — Inject RedisService into TenantsModule

**File:** `src/modules/public/tenants/tenants.module.ts`

Import `RedisModule` and add `RedisService` to the providers/imports so `TenantsService` can use it.

### 6. Frontend — Send `queryId` instead of token counts

**File:** `cmrs-frontend/src/api/tenant/tenant.quota.service.ts`

```typescript
export type TDecrementCreditQuotaPayload = {
  queryId: string
}
```

**File:** `cmrs-frontend/src/features/app/agent/components/chat-interface.tsx`

Change the `decrementCreditQuotaMutation.mutate()` call to send `queryId` from the streaming state (already available as `currentQueryIdRef.current`):

```typescript
if (tenant?.id && currentQueryIdRef.current) {
  decrementCreditQuotaMutation.mutate({
    queryId: currentQueryIdRef.current,
  }, {
    onError: (error) => console.error('Failed to decrement credit quota:', error),
    onSuccess: (data) => console.log('Credit quota decremented. Remaining:', data.creditQuota)
  })
}
```

This removes the need for `answerCompleteData?.usage` in the condition — the backend reads usage from Redis.

### 7. Frontend — Remove usage parsing from SSE (optional cleanup)

**File:** `cmrs-frontend/src/api/agent/ama.hooks.ts`

The `case 'complete':` block no longer needs to parse `usage` from the JSON content. Can simplify back to the original or keep for logging — no functional impact.

## Files modified (summary)

| Service  | File                          | Change                                              |
| -------- | ----------------------------- | --------------------------------------------------- |
| Backend  | `dto/update-credit-quota.dto.ts` | `inputTokens`/`outputTokens` → `queryId`         |
| Backend  | `redis/redis.service.ts`      | Add `getStreamUsage()` method                       |
| Backend  | `tenants.controller.ts`       | Pass `body.queryId`                                 |
| Backend  | `tenants.service.ts`          | Inject RedisService, read usage from Redis          |
| Backend  | `tenants.module.ts`           | Import RedisModule                                  |
| Frontend | `tenant.quota.service.ts`     | Payload type → `{ queryId }`                        |
| Frontend | `chat-interface.tsx`          | Send `currentQueryIdRef.current` instead of tokens  |

## Security properties

- Users can only trigger deduction for queries that actually exist in Redis
- Token counts come from Redis (written by classifier), not from the client
- Redis stream entries expire after 20 minutes (set by classifier)
- Each query_id is unique per chat request — no replay risk beyond the 20min TTL

## Verification

1. Send a chat message
2. Check `PATCH .../credit-quota` request body contains `{ queryId: "..." }` (no token counts)
3. Check backend logs: it reads usage from `query_stream:{queryId}` in Redis
4. Verify `credit_quota` decreased in DB
5. Try sending a fake `queryId` — should get 400 Bad Request
6. Try replaying the same `queryId` after stream expires — should get 400
