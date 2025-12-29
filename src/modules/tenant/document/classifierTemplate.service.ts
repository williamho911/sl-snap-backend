import {
  Injectable,
  Logger,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { Connection, Repository } from 'typeorm';
import { Inject } from '@nestjs/common';
import { CONNECTION } from '../../tenancy/tenancy.symbols';
import {
  ClassifierTemplateEntity,
  ClassifierConfig,
} from './entities/classifierTemplate.entity';
import { CreateClassifierTemplateDto } from './dto/CreateClassifierTemplate.dto';
import { UpdateClassifierTemplateDto } from './dto/UpdateClassifierTemplate.dto';
import { GetClassifierTemplateListDto } from './dto/GetClassifierTemplateList.dto';

@Injectable()
export class ClassifierTemplateService {
  private readonly logger = new Logger(ClassifierTemplateService.name);
  private readonly classifierTemplateRepository: Repository<ClassifierTemplateEntity>;

  constructor(@Inject(CONNECTION) private readonly connection: Connection) {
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
      sentimentConfig: templateData.sentimentConfig,
      categoryConfig: templateData.categoryConfig,
      productConfig: templateData.productConfig,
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
    if (updateData.sentimentConfig) {
      console.log('🔄 SERVICE: Updating sentimentConfig:', JSON.stringify(updateData.sentimentConfig, null, 2));
      template.sentimentConfig = updateData.sentimentConfig;
    }
    if (updateData.categoryConfig) {
      console.log('🔄 SERVICE: Updating categoryConfig:', JSON.stringify(updateData.categoryConfig, null, 2));
      template.categoryConfig = updateData.categoryConfig;
    }
    if (updateData.productConfig) {
      console.log('🔄 SERVICE: Updating productConfig:', JSON.stringify(updateData.productConfig, null, 2));
      template.productConfig = updateData.productConfig;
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
      sentimentPrompt: this.buildSentimentPrompt(template.sentimentConfig),
      categoryPrompt: this.buildCategoryPrompt(template.categoryConfig),
      productPrompt: this.buildProductPrompt(template.productConfig),
    };
  }

  /**
   * Build sentiment prompt from configuration
   */
  buildSentimentPrompt(sentiments: ClassifierConfig[]): string {
    const sentimentsList = sentiments
      .map(
        (sent, index) => `**${index + 1}. ${sent.name}**: ${sent.description}`,
      )
      .join('\n    ');

    return `Using the data provided (each line formatted as 'uid', 'original_post_title', 'original_sentiment', 'comment_message', 'commenter_name', 'comment_date', 'comment_id', 'country', 'brand_name'), 
    perform sentiment analysis and spaminess detection. 

    Return a JSON list with the following fields:
    - uid: Unique identifier
    - sentiment_scores: A dictionary with keys "Positive", "Neutral", and "Negative", each mapped to a score between 0 and 1 (1 = 100% confidence in classification)

    ### **Sentiments:**

    ${sentimentsList}

    **Reply with a valid JSON list and no "\`\`\`json \`\`\`" markdown:**

    Example response:
      [
        {
          "uid": "...",
          "sentiment_scores": {"Positive": 0.8, "Neutral": 0.1, "Negative": 0.1},
          "main_sentiment": "..."
        }
      ]`;
  }

  /**
   * Build category prompt from configuration
   */
  buildCategoryPrompt(categories: ClassifierConfig[]): string {
    const categoriesList = categories
      .map((cat, index) => `**${index + 1}. ${cat.name}**: ${cat.description}`)
      .join('\n    ');

    return `Using the provided data (formatted as 'uid', 'original_post_title', 'original_sentiment', 'comment_message', 'commenter_name', 'comment_date', 'comment_id', 'country', 'brand_name'), choose the most relevant category based on the specified financial topics and their criteria. Include the category ID for the classification. If the discussion does not fit any category, classify it as "Unsure"

    ### **Categories:**

    ${categoriesList}

    If the post is unclear or does not fit into any of the above categories. then set category_id: 999 & category_name: Unsure

    Use this structure to accurately classify each line.

    **Do not miss important keywords. Reply with a valid JSON list and no "\`\`\`json \`\`\`" markdown:**

    [
        {
        "uid": "...",
        "category_id": "..",
        "category_name": ".."
        }
    ]`;
  }

  /**
   * Build product prompt from configuration
   */
  buildProductPrompt(products: ClassifierConfig[]): string {
    const productsList = products
      .map(
        (prod, index) => `**${index + 1}. ${prod.name}**: ${prod.description}`,
      )
      .join('\n    ');

    return `Using the provided data (formatted as 'uid', 'original_post_title', 'original_sentiment', 'comment_message', 'commenter_name', 'comment_date', 'comment_id', 'country', 'brand_name'), classify each record into the most relevant product category. Include ONLY the product ID and product name for the classification.

    **Important:** Focus on identifying whether the content involves {brand_name} Bank and its services or products.**

    ### **Products:**

    ${productsList}

    If the post is unclear or does not fit into any of the above product categories. then set product_id: 9999 & product_name: Unsure

    **IMPORTANT: Return ONLY uid, product_id, and product_name. Do not include any relevance scores or additional fields.**

    **Do not miss important keywords. Reply with a valid JSON list and no "\`\`\`json \`\`\`" markdown:**

    [
        {
        "uid": "...",
        "product_id": "..",
        "product_name": ".."
        }
    ]`;
  }
}
