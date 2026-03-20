import { Injectable } from '@nestjs/common';
import { Repository } from 'typeorm';
import { SubscriptionPlan } from '../modules/public/subscription/subscription-plan.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { getTenantConnection } from '../modules/tenancy/tenancy.utils';
import { LLMModelEntity } from '../modules/tenant/setting/entities/llm-model.entity';

@Injectable()
export class SeedService {
  constructor(
    @InjectRepository(SubscriptionPlan)
    private readonly planRepository: Repository<SubscriptionPlan>,
  ) {}

  // Cost formula: cost = inputTokens × inputCost + outputTokens × outputCost
  // Estimated per chat: ~2,500 input tokens + ~800 output tokens
  //
  // +----------------+-----------+------------+-------------+-------------+--------+
  // | Plan           | inputCost | outputCost | creditQuota | ~cost/chat  | ~chats |
  // +----------------+-----------+------------+-------------+-------------+--------+
  // | Basic 6mo      |         2 |          6 |     500,000 |       9,800 |     52 |
  // | Basic 8mo      |         1 |          3 |   1,000,000 |       4,900 |    204 |
  // | Premium 12mo   |         1 |          2 |   5,000,000 |       4,100 |  1,219 |
  // +----------------+-----------+------------+-------------+-------------+--------+
  async seedSubscriptionPlans() {
    await this.planRepository.upsert(
      [
        {
          name: 'Basic Plan (6 months)',
          duration: 6,
          maxUserAdmins: 1,
          maxUsers: 3,
          price: 10.5,
          amaQuota: 5,
          creditQuota: 500_000,
          outputCost: 6,
          inputCost: 2,
        },
        {
          name: 'Basic Plan (8 months)',
          duration: 8,
          maxUserAdmins: 1,
          maxUsers: 5,
          price: 15.5,
          amaQuota: 10,
          creditQuota: 1_000_000,
          outputCost: 3,
          inputCost: 1,
        },
        {
          name: 'Premium Plan (12 months)',
          duration: 12,
          maxUserAdmins: 3,
          maxUsers: 10,
          price: 49,
          amaQuota: 30,
          creditQuota: 5_000_000,
          outputCost: 2,
          inputCost: 1,
        },
      ],
      {
        conflictPaths: ['name'],
        upsertType: 'on-conflict-do-update',
      },
    );
  }

  async seedLLMModels(tenantId: string) {
    const connection = await getTenantConnection(tenantId);
    const llmModelRepository = connection.getRepository(LLMModelEntity);

    const seedData = [
      {
        name: 'GPT-4o',
        description: 'Most capable model for complex reasoning tasks.',
        provider: 'OpenAI',
        model: 'gpt-4o',
        enabled: true,
        capabilities: ['text-generation', 'code-generation', 'analysis'],
        pricing: {
          inputCost: 0.005,
          outputCost: 0.015,
          currency: 'USD',
        },
      },
      {
        name: 'Claude 3.5 Sonnet',
        description: 'Excellent for analysis and creative tasks.',
        provider: 'Anthropic',
        model: 'claude-3-5-sonnet-20241022',
        enabled: true,
        capabilities: ['text-generation', 'analysis', 'reasoning'],
        pricing: {
          inputCost: 0.003,
          outputCost: 0.015,
          currency: 'USD',
        },
      },
      {
        name: 'Gemini 1.5 Pro',
        description: 'Multimodal model with long context window.',
        provider: 'Google',
        model: 'gemini-1.5-pro',
        enabled: false,
        capabilities: ['text-generation', 'vision', 'multimodal'],
        pricing: {
          inputCost: 0.0035,
          outputCost: 0.0105,
          currency: 'USD',
        },
      },
    ];

    for (const modelData of seedData) {
      const existingModel = await llmModelRepository.findOne({
        where: { name: modelData.name },
      });

      if (!existingModel) {
        const model = llmModelRepository.create(modelData);
        await llmModelRepository.save(model);
        console.log(
          `Created LLM model: ${modelData.name} for tenant: ${tenantId}`,
        );
      } else {
        console.log(
          `LLM model already exists: ${modelData.name} for tenant: ${tenantId}`,
        );
      }
    }

    await connection.destroy();
  }
}
