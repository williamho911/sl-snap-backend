import {
  Controller,
  ForbiddenException,
  Post,
  Body,
  Get,
  Req,
  Res,
  Param,
  Query,
  Headers,
  Sse,
  SetMetadata,
} from '@nestjs/common';
import { Observable } from 'rxjs';
// import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AmaService } from './ama.service';
import { ClassifierService } from '../../../services/classifier.service';
import { AskQuestionDto, AmaChatDto } from './dto/ask-question.dto';
import { AmaResponseDto } from './dto/ama-response.dto';
import { Roles } from '../../../decorators/roles.decorator';
import { RoleName } from '../user/users.constant';
import { DocumentService } from '../document/document.service';

@Controller('ama')
// @UseGuards(JwtAuthGuard)
export class AmaController {
  constructor(
    private readonly amaService: AmaService,
    private readonly classifierService: ClassifierService,
    private readonly documentService: DocumentService,
  ) {}

  private async assertDatasetApproved(datasetName: string): Promise<void> {
    const approved = await this.documentService.getApprovedDatasetIdentifiers();
    if (!approved.includes(datasetName)) {
      throw new ForbiddenException(`Dataset "${datasetName}" is not approved`);
    }
  }

  @Post('ask')
  async askQuestion(
    @Body() askQuestionDto: AskQuestionDto,
    @Req() request: any,
  ): Promise<AmaResponseDto> {
    const tenantId = request.tenantId;
    const userId = request.user.id;

    return this.amaService.askQuestion(tenantId, userId, askQuestionDto);
  }

  @Post('chatting')
  async chat(@Body() amaChatDto: AmaChatDto): Promise<AmaResponseDto> {
    // const tenantId = request.tenantId;
    // const userId = request.user.id;
    const tenantId = 'ama-rrwe';
    const userId = '09292';

    return this.amaService.chat(tenantId, userId, amaChatDto);
  }

  @SetMetadata('isPublic', true)
  @Post('chat-streamlit-compatible')
  async chatStreamlitCompatible(@Body() amaChatDto: AmaChatDto): Promise<any> {
    const tenantId = 'test-tenant';
    const userId = 'test-user';

    return this.amaService.chatStreamlitCompatible(
      tenantId,
      userId,
      amaChatDto,
    );
  }

  @SetMetadata('isPublic', true)
  @Post('chat-enhanced')
  async chatEnhanced(@Body() amaChatDto: AmaChatDto): Promise<any> {
    const tenantId = 'test-tenant';
    const userId = 'test-user';

    return this.amaService.chatEnhanced(tenantId, userId, amaChatDto);
  }

  @Get('models')
  async getAvailableModels(): Promise<{ models: string[] }> {
    const models = await this.amaService.getAvailableModels();
    return { models };
  }

  @Get('response-formats')
  async getResponseFormats(): Promise<{ formats: string[] }> {
    const formats = await this.amaService.getResponseFormats();
    return { formats };
  }

  @Get('datasets')
  async getAvailableDatasets(): Promise<{ datasets: string[] }> {
    const allDatasets = await this.amaService.getAvailableDatasets();
    const approvedIdentifiers =
      await this.documentService.getApprovedDatasetIdentifiers();
    const datasets = allDatasets.filter((ds) =>
      approvedIdentifiers.includes(ds),
    );
    return { datasets };
  }

  @Sse('chat/stream')
  chatStream(@Body() amaChatDto: AmaChatDto): Observable<any> {
    const tenantId = 'ama-rrwe';
    const userId = '09292';

    return this.amaService.chatStream(tenantId, userId, amaChatDto);
  }

  @Post('thinking')
  async getThinking(
    @Body() amaChatDto: AmaChatDto,
    @Req() request: any,
  ): Promise<any> {
    const tenantId = request.tenantId || 'test-tenant';
    // const userId = request.user?.id || 'test-user';
    return this.amaService.getThinking(tenantId, amaChatDto);
  }

  @SetMetadata('isPublic', true)
  @Post('thinking/stream')
  async streamThinkingTitles(
    @Body() amaChatDto: AmaChatDto,
    @Res({ passthrough: false }) response: any,
  ) {
    console.log('🔄🔄🔄 NestJS Controller: NEW SSE METHOD CALLED!!! 🔄🔄🔄');
    console.log(
      '🔄 NestJS Controller: Request body:',
      JSON.stringify(amaChatDto),
    );

    // Use hardcoded values for development/testing like other endpoints
    const tenantId = 'test-tenant';
    const userId = 'test-user';

    // Set proper SSE headers
    response.setHeader('Content-Type', 'text/event-stream');
    response.setHeader('Cache-Control', 'no-cache');
    response.setHeader('Connection', 'keep-alive');
    response.setHeader('Access-Control-Allow-Origin', '*');
    response.setHeader('Access-Control-Allow-Headers', 'Cache-Control');
    response.setHeader('X-Accel-Buffering', 'no'); // Disable nginx buffering

    console.log(
      '🔄 NestJS Controller: Headers set, calling streamThinkingTitles service method',
    );

    // Call the actual service method
    return this.amaService.streamThinkingTitles(
      tenantId,
      userId,
      amaChatDto,
      response,
    );
  }

  @Post('generate-summary')
  @Roles(RoleName.Superuser, RoleName.Admin)
  async generateSummary(
    @Body() body: { answersData: string; originalQuery: string; model: string },
  ): Promise<any> {
    return this.amaService.generateSummary(
      body.answersData,
      body.originalQuery,
      body.model,
    );
  }

  @Post('generate-structured-text')
  @Roles(RoleName.Superuser, RoleName.Admin)
  async generateStructuredText(
    @Body()
    body: {
      header: string;
      footer: string;
      answersData: string;
      model: string;
    },
  ): Promise<any> {
    return this.amaService.generateStructuredText(
      body.header,
      body.footer,
      body.answersData,
      body.model,
    );
  }

  @Post('enhanced-analysis')
  @Roles(RoleName.Superuser, RoleName.Admin)
  async enhancedAnalysis(
    @Body() amaChatDto: AmaChatDto,
    @Req() request: any,
  ): Promise<any> {
    const tenantId = request.tenantId || 'ama-rrwe';
    // const userId = request.user?.id || '09292';

    return this.amaService.enhancedAnalysis(tenantId, amaChatDto);
  }

  @Get('filtered-dataset/:datasetName')
  async getFilteredDataset(
    @Param('datasetName') datasetName: string,
  ): Promise<{ data: any[] }> {
    await this.assertDatasetApproved(datasetName);
    const data = await this.amaService.getFilteredDataset(datasetName);
    return { data };
  }

  @Post('dataset-charts')
  async getDatasetCharts(
    @Body() request: { dataset: string; filters?: any },
    @Headers('x-tenant-id') tenantId?: string,
  ): Promise<any> {
    const approvedIdentifiers =
      await this.documentService.getApprovedDatasetIdentifiers();
    const requestedDatasets: string[] = request.filters?.datasets || [];
    const scopedDatasets =
      requestedDatasets.length > 0
        ? requestedDatasets.filter((ds) => approvedIdentifiers.includes(ds))
        : approvedIdentifiers;
    const scopedFilters = {
      ...(request.filters || {}),
      datasets: scopedDatasets,
    };
    const tenantSlug = tenantId || 'cmrs';
    // Note: request.dataset is a legacy field (frontend hardcodes '2025-05-07 Data').
    // The classifier charts endpoint ignores it and uses filters.datasets instead.
    // It is forwarded as-is for backward compatibility but is NOT validated.
    return this.classifierService.getDatasetCharts(
      request.dataset,
      scopedFilters,
      tenantSlug,
    );
  }

  @Post('lookup-uids')
  async lookupUIDs(
    @Body() request: { uids: string[]; dataset: string },
  ): Promise<any> {
    const approvedIdentifiers =
      await this.documentService.getApprovedDatasetIdentifiers();
    if (request.dataset) {
      if (!approvedIdentifiers.includes(request.dataset)) {
        throw new ForbiddenException(
          `Dataset "${request.dataset}" is not approved`,
        );
      }
    }
    return this.classifierService.lookupUIDs(request.uids, request.dataset);
  }

  @SetMetadata('isPublic', true)
  @Get('datasets/:datasetName/filters')
  async getDatasetFilters(
    @Param('datasetName') datasetName: string,
  ): Promise<any> {
    await this.assertDatasetApproved(datasetName);
    return this.classifierService.getDatasetFilters(datasetName);
  }

  /**
   * Get filter options with dynamic dataset scoping.
   * When datasets query param is provided, returns filter options
   * (categories, products, brands, etc.) scoped to only those datasets.
   */
  @SetMetadata('isPublic', true)
  @Get('dataset-filters')
  async getDatasetFiltersScoped(
    @Query('datasets') datasets?: string | string[],
    @Headers('x-tenant-id') tenantId?: string,
  ): Promise<any> {
    // Normalize datasets to array (query param can be string or string[])
    const datasetArray = datasets
      ? Array.isArray(datasets)
        ? datasets
        : [datasets]
      : undefined;
    // Use tenant from header, fallback to 'cmrs' for backward compatibility
    const tenantSlug = tenantId || 'cmrs';
    // Gate: resolve approved datasets directly from DocumentService (request-scoped)
    const approvedIdentifiers =
      await this.documentService.getApprovedDatasetIdentifiers();
    const approvedDatasets =
      datasetArray && datasetArray.length > 0
        ? datasetArray.filter((ds) => approvedIdentifiers.includes(ds))
        : approvedIdentifiers;
    const result = await this.classifierService.getDatasetFiltersScoped(
      approvedDatasets,
      tenantSlug,
    );
    // Ensure the returned datasets list only contains approved datasets
    if (result?.datasets) {
      result.datasets = result.datasets.filter((ds: string) =>
        approvedIdentifiers.includes(ds),
      );
    }
    return result;
  }

  // NEW STREAMLIT-STYLE ENDPOINTS
  @SetMetadata('isPublic', true)
  @Post('chat-streamlit-style')
  async chatStreamlitStyle(@Body() amaChatDto: AmaChatDto): Promise<any> {
    const tenantId = 'test-tenant';
    const userId = 'test-user';

    return this.amaService.chatStreamlitStyle(tenantId, userId, amaChatDto);
  }

  @SetMetadata('isPublic', true)
  @Post('chat-streamlit-style/stream')
  async chatStreamlitStyleStream(
    @Body() amaChatDto: AmaChatDto,
    @Res({ passthrough: false }) response: any,
  ) {
    console.log('🆕 NestJS Controller: Streamlit-style streaming called');
    console.log('🔄 Request body:', JSON.stringify(amaChatDto));

    const tenantId = 'test-tenant';
    const userId = 'test-user';

    // Set proper SSE headers
    response.setHeader('Content-Type', 'text/event-stream');
    response.setHeader('Cache-Control', 'no-cache');
    response.setHeader('Connection', 'keep-alive');
    response.setHeader('Access-Control-Allow-Origin', '*');
    response.setHeader('Access-Control-Allow-Headers', 'Cache-Control');
    response.setHeader('X-Accel-Buffering', 'no');

    return this.amaService.chatStreamlitStyleStream(
      tenantId,
      userId,
      amaChatDto,
      response,
    );
  }
}
