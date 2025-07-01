import { Inject, Injectable, Logger } from "@nestjs/common";
import { Connection, Repository } from "typeorm";
import { LLMModelEntity } from "./entities/llm-model.entity";
import { CONNECTION } from "../../tenancy/tenancy.symbols";

@Injectable()
export class TenantSettingsService {
  private logger = new Logger(TenantSettingsService.name);
  private readonly llmModelRepository: Repository<LLMModelEntity>;

  constructor(@Inject(CONNECTION) private readonly connection: Connection) {
    if (this.connection) {
      this.llmModelRepository = this.connection.getRepository(LLMModelEntity);
    }
  }

  async getLLMModels() {
    if (!this.llmModelRepository) {
      throw new Error('Tenant connection not available');
    }

    try {
      const models = await this.llmModelRepository.find({
        where: { isActive: true },
        order: { createdAt: 'DESC' }
      });

      return {
        models,
        count: models.length
      };
    } catch (error) {
      this.logger.error('Failed to fetch LLM models', error);
      throw error;
    }
  }

  async updateLLMModel(modelId: string, updateData: Partial<LLMModelEntity>) {
    if (!this.llmModelRepository) {
      throw new Error('Tenant connection not available');
    }

    try {
      const result = await this.llmModelRepository.update(modelId, updateData);
      
      if (result.affected === 0) {
        throw new Error('LLM Model not found');
      }

      return await this.llmModelRepository.findOne({ where: { id: modelId } });
    } catch (error) {
      this.logger.error(`Failed to update LLM model ${modelId}`, error);
      throw error;
    }
  }
}