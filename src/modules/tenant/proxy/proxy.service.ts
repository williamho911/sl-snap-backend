import { Injectable, NotFoundException } from '@nestjs/common';
import { IsNull, Like } from 'typeorm';
import {
  getPublicConnection,
  getTenantConnection,
} from '../../tenancy/tenancy.utils';
import { ContextProvider } from '../../../providers/context.provider';
import { Subscription, Tenant } from '../../public/tenants/tenant.entity';
import { tenantCMRS } from '../../../common/constants';
import { CustomFieldEntity } from '../../public/custom-fields/custom-field.entity';
import { CustomFieldCreateDto } from '../custom-field/dto/CustomFieldCreate.dto';
import { CustomFieldEditDto } from '../custom-field/dto/CustomFieldEdit.dto';
import { ClassificationSchemaEntity } from '../classification-schema/entities/classification-schema.entity';
import { ClassificationSchemaCreateDto } from '../classification-schema/dto/ClassificationSchemaCreate.dto';
import { ClassificationSchemaEditDto } from '../classification-schema/dto/ClassificationSchemaEdit.dto';
import { ClassificationSchemaMoveNodeDto } from '../classification-schema/dto/ClassificationSchemaMoveNode.dto';
import { ClassificationSchemaCreateChildDto } from '../classification-schema/dto/ClassificationSchemaCreateChild.dto';
import { ClassificationLabelEntity } from '../classification-schema/entities/classification-label.entity';
import { ClassificationLabelCreateDto } from '../classification-schema/dto/ClassificationLabelCreate.dto';
import { ClassificationLabelEditDto } from '../classification-schema/dto/ClassificationLabelEdit.dto';

@Injectable()
export class ProxyService {
  constructor() {}

  async getAllTenants() {
    const conn = await getPublicConnection();
    const tenantRepository = conn.getRepository(Tenant);
    return tenantRepository.find();
  }

  async getPaginatedCustomFields(params: { skip: number; take: number }) {
    const { skip, take } = params;
    const conn = await getPublicConnection();
    const customFieldRepository = conn.getRepository(CustomFieldEntity);

    const [items, count] = await customFieldRepository
      .createQueryBuilder('customField')
      .orderBy('customField.createdAt', 'DESC')
      .skip(skip)
      .take(take)
      .getManyAndCount();

    return { items, count };
  }

  async createCustomField(model: CustomFieldCreateDto) {
    const { name, description } = model;

    const conn = await getPublicConnection();
    const customFieldRepository = conn.getRepository(CustomFieldEntity);
    await customFieldRepository.save(
      customFieldRepository.create({
        name,
        identifier: name.replace(/ /g, '_').toLowerCase(),
        description,
      }),
    );
  }

  async updateCustomField(
    model: CustomFieldEditDto,
  ): Promise<CustomFieldEntity> {
    const { id, name, description } = model;

    if (!name?.trim()) {
      throw new Error('Name is required and cannot be empty');
    }

    const conn = await getPublicConnection();
    const customFieldRepository = conn.getRepository(CustomFieldEntity);

    const updateData: Partial<CustomFieldEntity> = {
      name: name.trim(),
      identifier: name.trim().replace(/ /g, '_').toLowerCase(),
    };

    if (description !== undefined) {
      updateData.description = description.trim();
    }

    const updateResult = await customFieldRepository.update({ id }, updateData);

    if (updateResult.affected === 0) {
      throw new NotFoundException(`Custom field with ID ${id} not found`);
    }

    const updatedField = await customFieldRepository.findOne({ where: { id } });
    if (!updatedField) {
      throw new Error('Failed to retrieve updated custom field');
    }

    return updatedField;
  }

  async updateTenantQuota(tenantId: string) {
    const conn = await getPublicConnection();
    const _tenantRepo = conn.getRepository(Tenant);
    const _subscriptionRepo = conn.getRepository(Subscription);

    const tenantWithSubscriptions = await _tenantRepo
      .createQueryBuilder('tenant')
      .leftJoinAndSelect(
        'tenant.subscriptions',
        'subscription',
        'subscription.isActive = true',
      )
      .orderBy('subscription.createdAt', 'DESC')
      .andWhere('tenant.id = :tenantId', { tenantId })
      .getOne();

    await _subscriptionRepo.decrement(
      { id: tenantWithSubscriptions?.subscriptions[0]?.id },
      'amaQuota',
      1,
    );
    const remainingQuota =
      tenantWithSubscriptions?.subscriptions[0]?.amaQuota || 0;
    return { amaQuota: remainingQuota - 1 };
  }

  async getTenantQuota(tenantId: string) {
    const conn = await getPublicConnection();
    const _tenantRepo = conn.getRepository(Tenant);

    const tenantSubscription = await _tenantRepo
      .createQueryBuilder('tenant')
      .leftJoinAndSelect(
        'tenant.subscriptions',
        'subscription',
        'subscription.isActive = true',
      )
      .orderBy('subscription.createdAt', 'DESC')
      .andWhere('tenant.id = :tenantId', { tenantId })
      .getOne();

    return { amaQuota: tenantSubscription?.subscriptions[0]?.amaQuota };
  }

  async updateTenantCreditQuota(tenantId: string, inputTokens: number, outputTokens: number) {
    const conn = await getPublicConnection();
    const _tenantRepo = conn.getRepository(Tenant);
    const _subscriptionRepo = conn.getRepository(Subscription);

    const tenantWithSubscriptions = await _tenantRepo
      .createQueryBuilder('tenant')
      .leftJoinAndSelect(
        'tenant.subscriptions',
        'subscription',
        'subscription.isActive = true',
      )
      .orderBy('subscription.createdAt', 'DESC')
      .andWhere('tenant.id = :tenantId', { tenantId })
      .getOne();

    const subscription = tenantWithSubscriptions?.subscriptions[0];
    if (!subscription) return { creditQuota: 0 };

    const cost =
      outputTokens * subscription.outputCost +
      inputTokens * subscription.inputCost;

    if (cost > 0) {
      // Only decrement if subscription has enough credits (prevent going negative)
      await _subscriptionRepo
        .createQueryBuilder()
        .update(Subscription)
        .set({
          creditQuota: () => '"credit_quota" - :cost',
          totalInputTokens: () => '"total_input_tokens" + :inputTokens',
          totalOutputTokens: () => '"total_output_tokens" + :outputTokens',
        })
        .where('id = :id AND "credit_quota" >= :cost', {
          id: subscription.id,
          cost,
          inputTokens,
          outputTokens,
        })
        .execute();
    }

    // Return the persisted value to avoid drift under concurrency
    const updated = await _subscriptionRepo.findOne({
      where: { id: subscription.id },
    });
    return { creditQuota: updated?.creditQuota ?? 0 };
  }

  async updateClassifierCreditQuota(tenantId: string, inputTokens: number, outputTokens: number) {
    const conn = await getPublicConnection();
    const _tenantRepo = conn.getRepository(Tenant);
    const _subscriptionRepo = conn.getRepository(Subscription);

    const tenantWithSubscriptions = await _tenantRepo
      .createQueryBuilder('tenant')
      .leftJoinAndSelect(
        'tenant.subscriptions',
        'subscription',
        'subscription.isActive = true',
      )
      .orderBy('subscription.createdAt', 'DESC')
      .andWhere('tenant.id = :tenantId', { tenantId })
      .getOne();

    const subscription = tenantWithSubscriptions?.subscriptions[0];
    if (!subscription) return { creditQuota: 0 };

    const cost =
      outputTokens * subscription.outputCost +
      inputTokens * subscription.inputCost;

    if (cost > 0) {
      await _subscriptionRepo
        .createQueryBuilder()
        .update(Subscription)
        .set({
          creditQuota: () => '"credit_quota" - :cost',
          classifierInputTokens: () => '"classifier_input_tokens" + :inputTokens',
          classifierOutputTokens: () => '"classifier_output_tokens" + :outputTokens',
        })
        .where('id = :id AND "credit_quota" >= :cost', {
          id: subscription.id,
          cost,
          inputTokens,
          outputTokens,
        })
        .execute();
    }

    const updated = await _subscriptionRepo.findOne({
      where: { id: subscription.id },
    });
    return { creditQuota: updated?.creditQuota ?? 0 };
  }

  async getTenantCreditQuota(tenantId: string) {
    const conn = await getPublicConnection();
    const _tenantRepo = conn.getRepository(Tenant);

    const tenantSubscription = await _tenantRepo
      .createQueryBuilder('tenant')
      .leftJoinAndSelect(
        'tenant.subscriptions',
        'subscription',
        'subscription.isActive = true',
      )
      .orderBy('subscription.createdAt', 'DESC')
      .andWhere('tenant.id = :tenantId', { tenantId })
      .getOne();

    return {
      creditQuota: tenantSubscription?.subscriptions[0]?.creditQuota ?? 0,
    };
  }

  async getTenantsWithSubscription(skip: number, take: number): Promise<any[]> {
    const conn = await getPublicConnection();
    const tenantRepository = conn.getRepository(Tenant);

    const getStatus = (subscriptions: any[]) => {
      const currentSubscription = subscriptions[0];
      const currentDate = new Date();
      if (currentSubscription) {
        // Calculate the difference in milliseconds
        const differenceInMs =
          currentSubscription.endDate.getTime() - currentDate.getTime();

        // Convert milliseconds to days
        const differenceInDays = Math.ceil(
          differenceInMs / (1000 * 60 * 60 * 24),
        );
        if (
          differenceInDays <= 30 &&
          currentSubscription.endDate > new Date()
        ) {
          return 'Expiring Soon';
        }

        return currentSubscription.endDate < new Date() ? 'Expired' : 'Active';
      }

      return 'Expired';
    };

    return tenantRepository
      .createQueryBuilder('tenant')
      .leftJoinAndSelect(
        'tenant.subscriptions',
        'subscription',
        'subscription.isActive = true',
      )
      .leftJoinAndSelect('subscription.subscriptionPlan', 'subscriptionPlan')
      .orderBy('subscription.createdAt', 'DESC')
      .where('tenant.slug NOT IN (:...excludedSlugs)', {
        excludedSlugs: [tenantCMRS],
      })
      .skip(skip)
      .take(take)
      .getMany()
      .then((tenants) =>
        tenants.map((tenant) => ({
          id: tenant.id,
          isActive: tenant.isActive,
          name: tenant.name,
          slug: tenant.slug,
          status: tenant.isActive ? getStatus(tenant.subscriptions) : 'Stopped',
          remainingAmaQuota:
            tenant.subscriptions.length > 0
              ? tenant.subscriptions[0]?.amaQuota
              : 0,
          allocatedAmaQuota:
            tenant.subscriptions.length > 0
              ? tenant.subscriptions[0]?.subscriptionPlan?.amaQuota
              : 0,
          remainingCreditQuota:
            tenant.subscriptions.length > 0
              ? tenant.subscriptions[0]?.creditQuota
              : 0,
          allocatedCreditQuota:
            tenant.subscriptions.length > 0
              ? tenant.subscriptions[0]?.subscriptionPlan?.creditQuota
              : 0,
          plan:
            tenant.subscriptions.length > 0
              ? tenant.subscriptions[0]?.subscriptionPlan
              : null,
          subscriptionStartDate:
            tenant.subscriptions.length > 0
              ? tenant.subscriptions[0]?.startDate || ' '
              : ' ',
          subscriptionEndDate:
            tenant.subscriptions.length > 0
              ? tenant.subscriptions[0]?.endDate || ' '
              : ' ',
        })),
      );
  }

  async getTenant(slug: string) {
    const conn = await getPublicConnection();
    const tenantRepository = conn.getRepository(Tenant);
    return tenantRepository.findOne({ where: { slug } });
  }

  async getCurrentTenantSubscription(): Promise<any | null> {
    const conn = await getPublicConnection();

    const tenantRepository = conn.getRepository(Tenant);
    const subscriptionRepository = conn.getRepository(Subscription);

    const tenant = await tenantRepository.findOne({
      where: { slug: ContextProvider.getTenantNameSpace() },
    });
    if (tenant) {
      const tenantSubscriptions = await subscriptionRepository.findOne({
        where: {
          tenantId: tenant.id,
        },
        relations: ['subscriptionPlan'],
        order: {
          createdAt: 'DESC',
        },
      });

      if (tenantSubscriptions) {
        return tenantSubscriptions.subscriptionPlan;
      }
    }

    return null;
  }

  // Classification Schema methods
  async getAllClassificationSchemas() {
    const tenantName = ContextProvider.getTenantNameSpace();
    const conn = await getTenantConnection(tenantName);
    const classificationSchemaRepository = conn.getRepository(
      ClassificationSchemaEntity,
    );

    return classificationSchemaRepository.find({
      relations: ['children'],
      order: {
        level: 'ASC',
        sortOrder: 'ASC',
        createdAt: 'ASC',
      },
    });
  }

  async getClassificationSchemaTree() {
    const tenantName = ContextProvider.getTenantNameSpace();
    const conn = await getTenantConnection(tenantName);
    const classificationSchemaRepository = conn.getRepository(
      ClassificationSchemaEntity,
    );

    // Get all nodes ordered by level and sort order
    const allNodes = await classificationSchemaRepository.find({
      order: {
        level: 'ASC',
        sortOrder: 'ASC',
      },
    });

    // Build tree structure
    const nodeMap = new Map<string, any>();
    const roots: any[] = [];

    // First pass: create map of all nodes
    allNodes.forEach((node) => {
      nodeMap.set(node.id, {
        ...node,
        children: [],
        hasChildren: false,
        childrenCount: 0,
      });
    });

    // Second pass: build tree structure
    allNodes.forEach((node) => {
      const nodeWithChildren = nodeMap.get(node.id)!;

      if (node.parentId) {
        const parent = nodeMap.get(node.parentId);
        if (parent) {
          parent.children.push(nodeWithChildren);
          parent.hasChildren = true;
          parent.childrenCount = parent.children.length;
        }
      } else {
        roots.push(nodeWithChildren);
      }
    });

    return {
      roots,
      totalNodes: allNodes.length,
      maxDepth: Math.max(...allNodes.map((n) => n.level), 0),
    };
  }

  async getPaginatedClassificationSchemas(params: {
    skip: number;
    take: number;
  }) {
    const { skip, take } = params;
    const tenantName = ContextProvider.getTenantNameSpace();
    const conn = await getTenantConnection(tenantName);
    const classificationSchemaRepository = conn.getRepository(
      ClassificationSchemaEntity,
    );

    const [items, count] = await classificationSchemaRepository
      .createQueryBuilder('classificationSchema')
      .orderBy('classificationSchema.createdAt', 'DESC')
      .skip(skip)
      .take(take)
      .getManyAndCount();

    return { items, count };
  }

  async getClassificationSchemaById(id: string) {
    const tenantName = ContextProvider.getTenantNameSpace();
    const conn = await getTenantConnection(tenantName);
    const classificationSchemaRepository = conn.getRepository(
      ClassificationSchemaEntity,
    );

    const schema = await classificationSchemaRepository.findOne({
      where: { id },
    });

    if (!schema) {
      throw new NotFoundException(
        `Classification schema with ID ${id} not found`,
      );
    }

    return schema;
  }

  async createClassificationSchema(model: ClassificationSchemaCreateDto) {
    const {
      abbreviation,
      name,
      definition,
      status = true,
      parentId,
      examples,
    } = model;

    const tenantName = ContextProvider.getTenantNameSpace();
    const conn = await getTenantConnection(tenantName);
    const classificationSchemaRepository = conn.getRepository(
      ClassificationSchemaEntity,
    );

    // Calculate level and path based on parent
    let level = 0;
    let path = '';
    let sortOrder = model.sortOrder || 0;

    if (parentId) {
      const parent = await classificationSchemaRepository.findOne({
        where: { id: parentId },
      });
      if (!parent) {
        throw new NotFoundException(
          `Parent classification schema with ID ${parentId} not found`,
        );
      }
      level = parent.level + 1;
      path = parent.path ? `${parent.path}/${parent.id}` : parent.id;

      // If sortOrder not provided, get next available position
      if (model.sortOrder === undefined) {
        const siblingCount = await classificationSchemaRepository.count({
          where: { parentId },
        });
        sortOrder = siblingCount;
      }
    } else {
      // Root level node
      if (model.sortOrder === undefined) {
        const rootCount = await classificationSchemaRepository.count({
          where: { parentId: IsNull() },
        });
        sortOrder = rootCount;
      }
    }

    const schema = await classificationSchemaRepository.save(
      classificationSchemaRepository.create({
        abbreviation,
        name,
        definition,
        status,
        parentId,
        level,
        sortOrder,
        path,
        examples,
      }),
    );

    return schema;
  }

  async updateClassificationSchema(
    model: ClassificationSchemaEditDto,
  ): Promise<ClassificationSchemaEntity> {
    const {
      id,
      abbreviation,
      name,
      definition,
      status,
      parentId,
      sortOrder,
      examples,
    } = model;

    const tenantName = ContextProvider.getTenantNameSpace();
    const conn = await getTenantConnection(tenantName);
    const classificationSchemaRepository = conn.getRepository(
      ClassificationSchemaEntity,
    );

    const existingSchema = await classificationSchemaRepository.findOne({
      where: { id },
    });
    if (!existingSchema) {
      throw new NotFoundException(
        `Classification schema with ID ${id} not found`,
      );
    }

    const updateData: Partial<ClassificationSchemaEntity> = {};

    if (abbreviation !== undefined) {
      updateData.abbreviation = abbreviation.trim();
    }
    if (name !== undefined) {
      updateData.name = name.trim();
    }
    if (definition !== undefined) {
      updateData.definition = definition.trim();
    }
    if (status !== undefined) {
      updateData.status = status;
    }
    if (sortOrder !== undefined) {
      updateData.sortOrder = sortOrder;
    }
    if (examples !== undefined) {
      updateData.examples = examples?.trim();
    }

    // Handle parent change (moving in tree)
    if (parentId !== undefined && parentId !== existingSchema.parentId) {
      // Validate new parent exists and prevent circular references
      if (parentId) {
        const newParent = await classificationSchemaRepository.findOne({
          where: { id: parentId },
        });
        if (!newParent) {
          throw new NotFoundException(
            `Parent classification schema with ID ${parentId} not found`,
          );
        }

        // Check for circular reference
        if (
          await this.wouldCreateCircularReference(
            classificationSchemaRepository,
            id,
            parentId,
          )
        ) {
          throw new Error('Cannot move node: would create circular reference');
        }

        updateData.parentId = parentId;
        updateData.level = newParent.level + 1;
        updateData.path = newParent.path
          ? `${newParent.path}/${newParent.id}`
          : newParent.id;
      } else {
        // Moving to root level
        updateData.parentId = null;
        updateData.level = 0;
        updateData.path = '';
      }

      // Update descendants if level changed
      await this.updateDescendantLevelsAndPaths(
        classificationSchemaRepository,
        id,
      );
    }

    const updateResult = await classificationSchemaRepository.update(
      { id },
      updateData,
    );

    if (updateResult.affected === 0) {
      throw new NotFoundException(
        `Classification schema with ID ${id} not found`,
      );
    }

    const updatedSchema = await classificationSchemaRepository.findOne({
      where: { id },
    });
    if (!updatedSchema) {
      throw new Error('Failed to retrieve updated classification schema');
    }

    return updatedSchema;
  }

  async deleteClassificationSchema(id: string): Promise<void> {
    const tenantName = ContextProvider.getTenantNameSpace();
    const conn = await getTenantConnection(tenantName);
    const classificationSchemaRepository = conn.getRepository(
      ClassificationSchemaEntity,
    );

    // Check if node has children
    const childrenCount = await classificationSchemaRepository.count({
      where: { parentId: id },
    });
    if (childrenCount > 0) {
      throw new Error(
        'Cannot delete node with children. Please delete or move children first.',
      );
    }

    const result = await classificationSchemaRepository.softDelete(id);

    if (result.affected === 0) {
      throw new NotFoundException(
        `Classification schema with ID ${id} not found`,
      );
    }
  }

  // New tree-specific methods
  async createChildClassificationSchema(
    model: ClassificationSchemaCreateChildDto,
  ) {
    const {
      parentId,
      abbreviation,
      name,
      definition,
      status = true,
      sortOrder,
      examples,
    } = model;

    const tenantName = ContextProvider.getTenantNameSpace();
    const conn = await getTenantConnection(tenantName);
    const classificationSchemaRepository = conn.getRepository(
      ClassificationSchemaEntity,
    );

    const parent = await classificationSchemaRepository.findOne({
      where: { id: parentId },
    });
    if (!parent) {
      throw new NotFoundException(
        `Parent classification schema with ID ${parentId} not found`,
      );
    }

    // Calculate sort order if not provided
    let childSortOrder = sortOrder || 0;
    if (sortOrder === undefined) {
      const siblingCount = await classificationSchemaRepository.count({
        where: { parentId },
      });
      childSortOrder = siblingCount;
    }

    const level = parent.level + 1;
    const path = parent.path ? `${parent.path}/${parent.id}` : parent.id;

    const schema = await classificationSchemaRepository.save(
      classificationSchemaRepository.create({
        abbreviation,
        name,
        definition,
        status,
        parentId,
        level,
        sortOrder: childSortOrder,
        path,
        examples,
      }),
    );

    return schema;
  }

  async moveClassificationSchemaNode(model: ClassificationSchemaMoveNodeDto) {
    const { nodeId, newParentId, newSortOrder } = model;

    const tenantName = ContextProvider.getTenantNameSpace();
    const conn = await getTenantConnection(tenantName);
    const classificationSchemaRepository = conn.getRepository(
      ClassificationSchemaEntity,
    );

    const node = await classificationSchemaRepository.findOne({
      where: { id: nodeId },
    });
    if (!node) {
      throw new NotFoundException(
        `Classification schema with ID ${nodeId} not found`,
      );
    }

    // Validate new parent if provided
    let newLevel = 0;
    let newPath = '';

    if (newParentId) {
      const newParent = await classificationSchemaRepository.findOne({
        where: { id: newParentId },
      });
      if (!newParent) {
        throw new NotFoundException(
          `Parent classification schema with ID ${newParentId} not found`,
        );
      }

      // Check for circular reference
      if (
        await this.wouldCreateCircularReference(
          classificationSchemaRepository,
          nodeId,
          newParentId,
        )
      ) {
        throw new Error('Cannot move node: would create circular reference');
      }

      newLevel = newParent.level + 1;
      newPath = newParent.path
        ? `${newParent.path}/${newParent.id}`
        : newParent.id;
    }

    // Calculate sort order if not provided
    let finalSortOrder = newSortOrder || 0;
    if (newSortOrder === undefined) {
      const siblingCount = await classificationSchemaRepository.count({
        where: { parentId: newParentId || IsNull() },
      });
      finalSortOrder = siblingCount;
    }

    // Update the node
    await classificationSchemaRepository.update(nodeId, {
      parentId: newParentId || null,
      level: newLevel,
      sortOrder: finalSortOrder,
      path: newPath,
    });

    // Update all descendants
    await this.updateDescendantLevelsAndPaths(
      classificationSchemaRepository,
      nodeId,
    );

    return classificationSchemaRepository.findOne({ where: { id: nodeId } });
  }

  async getClassificationSchemaChildren(parentId: string | null) {
    const tenantName = ContextProvider.getTenantNameSpace();
    const conn = await getTenantConnection(tenantName);
    const classificationSchemaRepository = conn.getRepository(
      ClassificationSchemaEntity,
    );

    return classificationSchemaRepository.find({
      where: { parentId: parentId || IsNull() },
      order: {
        sortOrder: 'ASC',
        createdAt: 'ASC',
      },
    });
  }

  async getClassificationSchemaAncestors(nodeId: string) {
    const tenantName = ContextProvider.getTenantNameSpace();
    const conn = await getTenantConnection(tenantName);
    const classificationSchemaRepository = conn.getRepository(
      ClassificationSchemaEntity,
    );

    const node = await classificationSchemaRepository.findOne({
      where: { id: nodeId },
    });
    if (!node || !node.path) {
      return [];
    }

    const ancestorIds = node.path.split('/');
    return classificationSchemaRepository.findByIds(ancestorIds);
  }

  // Helper methods
  private async wouldCreateCircularReference(
    repository: any,
    nodeId: string,
    newParentId: string,
  ): Promise<boolean> {
    // Check if newParentId is a descendant of nodeId
    const descendants = await repository.find({
      where: { path: Like(`%${nodeId}%`) },
    });

    return descendants.some((desc: any) => desc.id === newParentId);
  }

  private async updateDescendantLevelsAndPaths(
    repository: any,
    nodeId: string,
  ): Promise<void> {
    // Get the updated node
    const node = await repository.findOne({ where: { id: nodeId } });
    if (!node) return;

    // Get all descendants
    const descendants = await repository.find({
      where: { path: Like(`%${nodeId}%`) },
      order: { level: 'ASC' },
    });

    // Update each descendant's level and path
    for (const descendant of descendants) {
      const pathParts = descendant.path?.split('/') || [];
      const nodeIndex = pathParts.indexOf(nodeId);

      if (nodeIndex !== -1) {
        // Calculate new level based on position in path
        const newLevel = node.level + (pathParts.length - nodeIndex);

        // Reconstruct path with updated parent paths
        const newPathParts = [...pathParts];
        newPathParts[nodeIndex] = nodeId; // Ensure nodeId is correct
        const newPath = newPathParts.join('/');

        await repository.update(descendant.id, {
          level: newLevel,
          path: newPath,
        });
      }
    }
  }

  // Classification Label Methods
  async getClassificationSchemaLabels(schemaId: string) {
    const tenantName = ContextProvider.getTenantNameSpace();
    const conn = await getTenantConnection(tenantName);
    const labelRepository = conn.getRepository(ClassificationLabelEntity);

    return await labelRepository.find({
      where: { classificationSchemaId: schemaId },
      order: { createdAt: 'ASC' },
    });
  }

  async getClassificationSchemaLabelById(schemaId: string, labelId: string) {
    const tenantName = ContextProvider.getTenantNameSpace();
    const conn = await getTenantConnection(tenantName);
    const labelRepository = conn.getRepository(ClassificationLabelEntity);

    return await labelRepository.findOne({
      where: {
        id: labelId,
        classificationSchemaId: schemaId,
      },
    });
  }

  async createClassificationSchemaLabel(
    schemaId: string,
    model: ClassificationLabelCreateDto,
  ) {
    const { name, definition, keywords, status = true } = model;

    const tenantName = ContextProvider.getTenantNameSpace();
    const conn = await getTenantConnection(tenantName);
    const labelRepository = conn.getRepository(ClassificationLabelEntity);

    const label = await labelRepository.save(
      labelRepository.create({
        name,
        definition,
        keywords: keywords || '',
        status,
        classificationSchemaId: schemaId,
      }),
    );

    return label;
  }

  async updateClassificationSchemaLabel(
    labelId: string,
    model: ClassificationLabelEditDto,
  ) {
    const { name, definition, keywords, status } = model;

    const tenantName = ContextProvider.getTenantNameSpace();
    const conn = await getTenantConnection(tenantName);
    const labelRepository = conn.getRepository(ClassificationLabelEntity);

    const existingLabel = await labelRepository.findOne({
      where: { id: labelId },
    });
    if (!existingLabel) {
      throw new NotFoundException(
        `Classification label with ID ${labelId} not found`,
      );
    }

    const updateData: Partial<ClassificationLabelEntity> = {};

    if (name !== undefined) updateData.name = name;
    if (definition !== undefined) updateData.definition = definition;
    if (keywords !== undefined) updateData.keywords = keywords;
    if (status !== undefined) updateData.status = status;

    await labelRepository.update(labelId, updateData);

    return await labelRepository.findOne({ where: { id: labelId } });
  }

  async deleteClassificationSchemaLabel(labelId: string) {
    const tenantName = ContextProvider.getTenantNameSpace();
    const conn = await getTenantConnection(tenantName);
    const labelRepository = conn.getRepository(ClassificationLabelEntity);

    const existingLabel = await labelRepository.findOne({
      where: { id: labelId },
    });
    if (!existingLabel) {
      throw new NotFoundException(
        `Classification label with ID ${labelId} not found`,
      );
    }

    await labelRepository.delete(labelId);
  }
}
