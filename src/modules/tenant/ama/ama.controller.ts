import { Controller, Post, Body, Get, Req, Res, Param, Sse, SetMetadata } from '@nestjs/common';
import { Observable } from 'rxjs';
// import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AmaService } from './ama.service';
import { AskQuestionDto, AmaChatDto } from './dto/ask-question.dto';
import { AmaResponseDto } from './dto/ama-response.dto';
import { Roles } from '../../../decorators/roles.decorator';
import { RoleName } from '../user/users.constant';

@Controller('ama')
// @UseGuards(JwtAuthGuard)
export class AmaController {
  constructor(private readonly amaService: AmaService) {}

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
  async chatStreamlitCompatible(
    @Body() amaChatDto: AmaChatDto,
  ): Promise<any> {
    const tenantId = 'test-tenant';
    const userId = 'test-user';

    return this.amaService.chatStreamlitCompatible(
      tenantId,
      userId,
      amaChatDto,
    );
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
    const datasets = await this.amaService.getAvailableDatasets();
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
  streamThinkingTitles(
    @Body() amaChatDto: AmaChatDto,
  ): Observable<any> {
    // Use hardcoded values for development/testing like other endpoints
    const tenantId = 'test-tenant';
    const userId = 'test-user';
    return this.amaService.streamThinkingTitles(tenantId, userId, amaChatDto);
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
    const data = await this.amaService.getFilteredDataset(datasetName);
    return { data };
  }

  @Post('dataset-charts')
  async getDatasetCharts(
    @Body() request: { dataset: string; filters?: any },
  ): Promise<any> {
    return this.amaService.getDatasetCharts(request.dataset, request.filters);
  }

  @Post('lookup-uids')
  async lookupUIDs(
    @Body() request: { uids: string[]; dataset: string },
  ): Promise<any> {
    return this.amaService.lookupUIDs(request.uids, request.dataset);
  }
}
