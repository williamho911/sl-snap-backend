import {
  Injectable,
  Logger,
  NotFoundException
} from '@nestjs/common';
import { DataSource, Repository } from 'typeorm';
import { Inject } from '@nestjs/common';
import { CONNECTION } from '../../tenancy/tenancy.symbols';
import {
  ClassifierTemplateEntity,
  ClassifierConfig,
  PromptConfig,
} from './entities/classifierTemplate.entity';
import { CreateClassifierTemplateDto } from './dto/CreateClassifierTemplate.dto';
import { UpdateClassifierTemplateDto } from './dto/UpdateClassifierTemplate.dto';
import { GetClassifierTemplateListDto } from './dto/GetClassifierTemplateList.dto';

/**
 * Strip surrounding whitespace from each config entry's `name` field.
 *
 * Names round-trip into `datasets.filter_options` on the classifier side and
 * are sent back as OpenSearch `term` filters. Trailing tabs/spaces cause those
 * queries to miss cleanly-indexed rows and surface as spurious "No data
 * available" in the UI. Normalize on write so the template stays the canonical
 * source.
 */
function normalizeConfig(config: ClassifierConfig[]): ClassifierConfig[];
function normalizeConfig(
  config: ClassifierConfig[] | undefined,
): ClassifierConfig[] | undefined {
  if (!Array.isArray(config)) return config;
  return config.map((item) =>
    item && typeof item.name === 'string'
      ? { ...item, name: item.name.trim() }
      : item,
  );
}

function sanitizeForXmlTag(name: string): string {
  return name.replace(/[<>&/"']/g, '').trim();
}

@Injectable()
export class ClassifierTemplateService {
  private readonly logger = new Logger(ClassifierTemplateService.name);
  private readonly classifierTemplateRepository: Repository<ClassifierTemplateEntity>;

  constructor(@Inject(CONNECTION) private readonly connection: DataSource) {
    try {
      this.classifierTemplateRepository = this.connection.getRepository(
        ClassifierTemplateEntity,
      );
    } catch (error) {
      this.logger.warn(
        'ClassifierTemplateEntity repository could not be initialized. Table may not exist yet.',
      );
      this.logger.warn(
        'Please run migrations to create the classifier_templates table.',
      );
    }
  }

  /**
   * Create a new classifier template
   */
  async createTemplate(params: {
    templateData: CreateClassifierTemplateDto;
    userId: string;
    tenantId?: string;
  }): Promise<ClassifierTemplateEntity> {
    if (!this.classifierTemplateRepository) {
      throw new Error(
        'ClassifierTemplate repository not initialized. Please ensure migrations have been run.',
      );
    }

    this.logger.log('=== CREATE TEMPLATE DEBUG ===');
    this.logger.log('Input params:', JSON.stringify(params, null, 2));

    const { templateData, userId, tenantId } = params;

    const templateToCreate = {
      templateName: templateData.templateName,
      description: templateData.description,
      sentimentConfig: normalizeConfig(templateData.sentimentConfig),
      categoryConfig: normalizeConfig(templateData.categoryConfig),
      productConfig: normalizeConfig(templateData.productConfig),
      sentimentPromptConfig: templateData.sentimentPromptConfig,
      categoryPromptConfig: templateData.categoryPromptConfig,
      productPromptConfig: templateData.productPromptConfig,
      createdByUserId: userId,
      tenantId,
      isPublic: templateData.isPublic || false,
    };

    this.logger.log(
      'Template data to create:',
      JSON.stringify(templateToCreate, null, 2),
    );

    const template = this.classifierTemplateRepository.create(templateToCreate);
    this.logger.log('Template entity created:', template);

    this.logger.log('About to save template to database...');
    const savedTemplate =
      await this.classifierTemplateRepository.save(template);

    this.logger.log(
      `✅ Successfully saved classifier template: ${savedTemplate.id} by user: ${userId}`,
    );
    this.logger.log('Saved template:', JSON.stringify(savedTemplate, null, 2));

    // Verify the record was actually saved by querying it back
    this.logger.log('🔍 Verifying record was saved by querying it back...');
    const verifyRecord = await this.classifierTemplateRepository.findOne({
      where: { id: savedTemplate.id },
    });

    if (verifyRecord) {
      this.logger.log('✅ VERIFICATION SUCCESS: Record found in database');
      this.logger.log(
        'Verified record:',
        JSON.stringify(verifyRecord, null, 2),
      );
    } else {
      this.logger.error(
        '❌ VERIFICATION FAILED: Record not found in database after save!',
      );
    }

    return savedTemplate;
  }

  /**
   * Get list of classifier templates with optional filtering
   */
  async getTemplates(params: {
    filters: GetClassifierTemplateListDto;
    userId: string;
    tenantId?: string;
  }): Promise<ClassifierTemplateEntity[]> {
    if (!this.classifierTemplateRepository) {
      this.logger.warn(
        'ClassifierTemplate repository not available. Returning empty list.',
      );
      return [];
    }
    const { filters, userId, tenantId } = params;

    const queryBuilder =
      this.classifierTemplateRepository.createQueryBuilder('template');

    // Base filter: user's own templates or public templates
    if (filters.includePublic) {
      queryBuilder.where(
        '(template.tenantId = :tenantId OR template.isPublic = :isPublic)',
        { tenantId, isPublic: true },
      );
    } else {
      queryBuilder.where('template.tenantId = :tenantId', { tenantId });
    }

    // Search filter
    if (filters.search) {
      queryBuilder.andWhere(
        '(template.templateName ILIKE :search OR template.description ILIKE :search)',
        { search: `%${filters.search}%` },
      );
    }

    // Created by filter
    if (filters.createdBy) {
      queryBuilder.andWhere('template.createdByUserId = :createdBy', {
        createdBy: filters.createdBy,
      });
    }

    queryBuilder.orderBy('template.createdAt', 'DESC');

    const templates = await queryBuilder.getMany();

    this.logger.log(
      `Retrieved ${templates.length} classifier templates for user: ${userId}`,
    );
    return templates;
  }

  /**
   * Get a specific classifier template by ID
   */
  async getTemplateById(params: {
    templateId: string;
    userId: string;
    tenantId?: string;
  }): Promise<ClassifierTemplateEntity> {
    const { templateId, userId, tenantId } = params;

    const template = await this.classifierTemplateRepository
      .createQueryBuilder('template')
      .where('template.id = :templateId', { templateId })
      .andWhere(
        '(template.tenantId = :tenantId OR template.isPublic = :isPublic)',
        { tenantId, isPublic: true },
      )
      .getOne();

    if (!template) {
      throw new NotFoundException(
        `Classifier template with ID ${templateId} not found`,
      );
    }

    this.logger.log(
      `Retrieved classifier template: ${templateId} by user: ${userId}`,
    );
    return template;
  }

  /**
   * Update a classifier template
   */
  async updateTemplate(params: {
    templateId: string;
    updateData: UpdateClassifierTemplateDto;
    userId: string;
    tenantId?: string;
  }): Promise<ClassifierTemplateEntity> {
    const { templateId, updateData, userId, tenantId } = params;

    console.log('🔄 SERVICE: updateTemplate called');
    console.log('🔄 SERVICE: templateId:', templateId);
    console.log('🔄 SERVICE: tenantId:', tenantId);
    console.log('🔄 SERVICE: updateData:', JSON.stringify(updateData, null, 2));

    const template = await this.classifierTemplateRepository.findOne({
      where: { id: templateId, tenantId },
    });

    console.log('🔄 SERVICE: Found template:', template ? 'YES' : 'NO');
    if (template) {
      console.log('🔄 SERVICE: Current template data:', JSON.stringify({
        id: template.id,
        templateName: template.templateName,
        description: template.description,
        sentimentConfig: template.sentimentConfig,
        categoryConfig: template.categoryConfig,
        productConfig: template.productConfig,
        isPublic: template.isPublic,
      }, null, 2));
    }

    if (!template) {
      throw new NotFoundException(
        `Classifier template with ID ${templateId} not found`,
      );
    }

    // Update fields if provided
    if (updateData.templateName !== undefined) {
      console.log('🔄 SERVICE: Updating templateName:', updateData.templateName);
      template.templateName = updateData.templateName;
    }
    if (updateData.description !== undefined) {
      console.log('🔄 SERVICE: Updating description:', updateData.description);
      template.description = updateData.description;
    }
    if (updateData.isPublic !== undefined) {
      console.log('🔄 SERVICE: Updating isPublic:', updateData.isPublic);
      template.isPublic = updateData.isPublic;
    }

    // Update configurations if provided
    if (updateData.sentimentConfig !== undefined) {
      console.log('🔄 SERVICE: Updating sentimentConfig:', JSON.stringify(updateData.sentimentConfig, null, 2));
      template.sentimentConfig = normalizeConfig(updateData.sentimentConfig);
    }
    if (updateData.categoryConfig !== undefined) {
      console.log('🔄 SERVICE: Updating categoryConfig:', JSON.stringify(updateData.categoryConfig, null, 2));
      template.categoryConfig = normalizeConfig(updateData.categoryConfig);
    }
    if (updateData.productConfig !== undefined) {
      console.log('🔄 SERVICE: Updating productConfig:', JSON.stringify(updateData.productConfig, null, 2));
      template.productConfig = normalizeConfig(updateData.productConfig);
    }
    if (updateData.sentimentPromptConfig !== undefined) {
      template.sentimentPromptConfig = updateData.sentimentPromptConfig;
    }
    if (updateData.categoryPromptConfig !== undefined) {
      template.categoryPromptConfig = updateData.categoryPromptConfig;
    }
    if (updateData.productPromptConfig !== undefined) {
      template.productPromptConfig = updateData.productPromptConfig;
    }

    console.log('🔄 SERVICE: About to save template with data:', JSON.stringify({
      id: template.id,
      templateName: template.templateName,
      description: template.description,
      sentimentConfig: template.sentimentConfig,
      categoryConfig: template.categoryConfig,
      productConfig: template.productConfig,
      isPublic: template.isPublic,
    }, null, 2));

    const updatedTemplate =
      await this.classifierTemplateRepository.save(template);

    console.log('🔄 SERVICE: Template saved successfully');
    console.log('🔄 SERVICE: Updated template data:', JSON.stringify({
      id: updatedTemplate.id,
      templateName: updatedTemplate.templateName,
      description: updatedTemplate.description,
      sentimentConfig: updatedTemplate.sentimentConfig,
      categoryConfig: updatedTemplate.categoryConfig,
      productConfig: updatedTemplate.productConfig,
      isPublic: updatedTemplate.isPublic,
    }, null, 2));

    this.logger.log(
      `Updated classifier template: ${templateId} by user: ${userId}`,
    );
    return updatedTemplate;
  }

  /**
   * Delete a classifier template
   */
  async deleteTemplate(params: {
    templateId: string;
    userId: string;
    tenantId?: string;
  }): Promise<void> {
    const { templateId, userId, tenantId } = params;

    const template = await this.classifierTemplateRepository.findOne({
      where: { id: templateId, tenantId },
    });

    if (!template) {
      throw new NotFoundException(
        `Classifier template with ID ${templateId} not found`,
      );
    }

    await this.classifierTemplateRepository.remove(template);

    this.logger.log(
      `Deleted classifier template: ${templateId} by user: ${userId}`,
    );
  }

  /**
   * Build prompts from template configuration (on-demand)
   */
  buildPromptsFromTemplate(template: ClassifierTemplateEntity): {
    sentimentPrompt: string;
    categoryPrompt: string;
    productPrompt: string;
  } {
    return {
      sentimentPrompt: this.buildSentimentPrompt(template.sentimentConfig, template.sentimentPromptConfig),
      categoryPrompt: this.buildCategoryPrompt(template.categoryConfig, template.categoryPromptConfig),
      productPrompt: this.buildProductPrompt(template.productConfig, template.productPromptConfig),
    };
  }

  /**
   * Build sentiment prompt from configuration
   */
  buildSentimentPrompt(
    sentiments: ClassifierConfig[],
    promptConfig?: PromptConfig,
  ): string {
    const introduction = promptConfig?.introduction ||
      `You are a sentiment analyst. Using the data provided (each line formatted as 'uid', 'original_post_title', 'original_sentiment', 'comment_message', 'commenter_name', 'comment_date', 'comment_id', 'country', 'brand_name'), perform sentiment analysis on each record.`;

    const labelDefinitions = sentiments
      .map(
        (sent) =>
          `<${sanitizeForXmlTag(sent.name)} Sentiment Definition>\n${sent.description}\n</${sanitizeForXmlTag(sent.name)} Sentiment Definition>`,
      )
      .join('\n\n');

    const exclusions = sentiments
      .filter((item) => item.exclusion?.trim())
      .map((item) => `- ${item.name}: ${item.exclusion!.trim()}`)
      .join('\n');

    const negativePromptSection = exclusions
      ? `\n<Negative Prompt>\n${exclusions}\n</Negative Prompt>\n`
      : '';

    const exampleInputSection = promptConfig?.exampleInput?.trim()
      ? `\n<Example Input>\n${promptConfig.exampleInput.trim()}\n</Example Input>\n`
      : '';

    const exampleOutputSection = promptConfig?.exampleOutput?.trim()
      ? `\n<Example Output>\n${promptConfig.exampleOutput.trim()}\n</Example Output>\n`
      : '';

    const priorityLine = promptConfig?.priority?.trim()
      ? `\n${promptConfig.priority.trim()}`
      : '';

    const allowedSentiments = sentiments.map((s) => s.name).join(', ');

    return `<Introduction>
${introduction}
</Introduction>

${labelDefinitions}
${negativePromptSection}${exampleInputSection}${exampleOutputSection}
<Formatted JSON Output>
Return a JSON list with the following fields:
- uid: Unique identifier
- sentiment_scores: A dictionary with keys for each sentiment above, each mapped to a score between 0 and 1 (1 = 100% confidence)
- main_sentiment: The sentiment with the highest score

STRICT LABEL CONSTRAINT: The "main_sentiment" value and all "sentiment_scores" keys MUST be exactly one of: [${allowedSentiments}].
Use the exact spelling, casing, and language as listed above. Do not translate, rephrase, abbreviate, or create new labels.

Reply with a valid JSON list and no "\`\`\`json \`\`\`" markdown.
</Formatted JSON Output>

<Closing Instruction>
Using the classification framework outlined above, please analyze each entry in the input table.${priorityLine}
</Closing Instruction>`;
  }

  /**
   * Build category prompt from configuration
   */
  buildCategoryPrompt(
    categories: ClassifierConfig[],
    promptConfig?: PromptConfig,
  ): string {
    const introduction = promptConfig?.introduction ||
      `You are a topic classifier. Using the provided data (formatted as 'uid', 'original_post_title', 'original_sentiment', 'comment_message', 'commenter_name', 'comment_date', 'comment_id', 'country', 'brand_name'), choose the most relevant category for each record.`;

    const labelDefinitions = categories
      .map(
        (cat) =>
          `<${sanitizeForXmlTag(cat.name)} Category Definition>\n${cat.description}\n</${sanitizeForXmlTag(cat.name)} Category Definition>`,
      )
      .join('\n\n');

    const exclusions = categories
      .filter((item) => item.exclusion?.trim())
      .map((item) => `- ${item.name}: ${item.exclusion!.trim()}`)
      .join('\n');

    const negativePromptSection = exclusions
      ? `\n<Negative Prompt>\n${exclusions}\n</Negative Prompt>\n`
      : '';

    const exampleInputSection = promptConfig?.exampleInput?.trim()
      ? `\n<Example Input>\n${promptConfig.exampleInput.trim()}\n</Example Input>\n`
      : '';

    const exampleOutputSection = promptConfig?.exampleOutput?.trim()
      ? `\n<Example Output>\n${promptConfig.exampleOutput.trim()}\n</Example Output>\n`
      : '';

    const priorityLine = promptConfig?.priority?.trim()
      ? `\n${promptConfig.priority.trim()}`
      : '';

    const allowedCategories = categories.map((c) => c.name).join(', ');

    return `<Introduction>
${introduction}
</Introduction>

${labelDefinitions}
${negativePromptSection}${exampleInputSection}${exampleOutputSection}
<Formatted JSON Output>
Return a JSON list with the following fields:
- uid: Unique identifier
- category_id: The 1-based index of the matched category
- category_name: The name of the matched category

STRICT LABEL CONSTRAINT: The "category_name" MUST be exactly one of: [${allowedCategories}].
Use the exact spelling, casing, and language as listed above. Do not translate, rephrase, combine with sub-categories, or create new labels.

Reply with a valid JSON list and no "\`\`\`json \`\`\`" markdown.
</Formatted JSON Output>

<Closing Instruction>
Using the classification framework outlined above, please analyze each entry in the input table.${priorityLine}
</Closing Instruction>`;
  }

  /**
   * Build product prompt from configuration
   */
  buildProductPrompt(
    products: ClassifierConfig[],
    promptConfig?: PromptConfig,
  ): string {
    const introduction = promptConfig?.introduction ||
      `You are a product classifier. Using the provided data (formatted as 'uid', 'original_post_title', 'original_sentiment', 'comment_message', 'commenter_name', 'comment_date', 'comment_id', 'country', 'brand_name'), classify each record into the most relevant product category. Focus on identifying whether the content involves {brand_name} and its services or products.`;

    const labelDefinitions = products
      .map(
        (prod) =>
          `<${sanitizeForXmlTag(prod.name)} Product Definition>\n${prod.description}\n</${sanitizeForXmlTag(prod.name)} Product Definition>`,
      )
      .join('\n\n');

    const exclusions = products
      .filter((item) => item.exclusion?.trim())
      .map((item) => `- ${item.name}: ${item.exclusion!.trim()}`)
      .join('\n');

    const negativePromptSection = exclusions
      ? `\n<Negative Prompt>\n${exclusions}\n</Negative Prompt>\n`
      : '';

    const exampleInputSection = promptConfig?.exampleInput?.trim()
      ? `\n<Example Input>\n${promptConfig.exampleInput.trim()}\n</Example Input>\n`
      : '';

    const exampleOutputSection = promptConfig?.exampleOutput?.trim()
      ? `\n<Example Output>\n${promptConfig.exampleOutput.trim()}\n</Example Output>\n`
      : '';

    const priorityLine = promptConfig?.priority?.trim()
      ? `\n${promptConfig.priority.trim()}`
      : '';

    const allowedProducts = products.map((p) => p.name).join(', ');

    return `<Introduction>
${introduction}
</Introduction>

${labelDefinitions}
${negativePromptSection}${exampleInputSection}${exampleOutputSection}
<Formatted JSON Output>
Return a JSON list with the following fields:
- uid: Unique identifier
- product_id: The 1-based index of the matched product
- product_name: The name of the matched product

STRICT LABEL CONSTRAINT: The "product_name" MUST be exactly one of: [${allowedProducts}].
Use the exact spelling, casing, and language as listed above. Do not translate, rephrase, append sub-categories, or create new labels.

IMPORTANT: Return ONLY uid, product_id, and product_name. Do not include any relevance scores or additional fields.
Reply with a valid JSON list and no "\`\`\`json \`\`\`" markdown.
</Formatted JSON Output>

<Closing Instruction>
Using the classification framework outlined above, please analyze each entry in the input table.${priorityLine}
</Closing Instruction>`;
  }
}
