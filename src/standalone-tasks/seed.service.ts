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

  async seedSubscriptionPlans() {
    await this.planRepository.upsert(
      [
        {
          name: 'Basic Plan (6 months)',
          price: 10.5,
        },
        {
          name: 'Basic Plan (8 months)',
          price: 15.5,
        },
        {
          name: 'Premium Plan (12 months)',
          price: 49,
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
