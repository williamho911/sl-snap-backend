import { Controller, Post, Body, Get, Req, Sse } from '@nestjs/common';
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

  @Post('chat')
  @Roles(RoleName.Superuser, RoleName.Admin)
  async chat(
    @Body() amaChatDto: AmaChatDto,
  ): Promise<AmaResponseDto> {
    // const tenantId = request.tenantId;
    // const userId = request.user.id;
    const tenantId = 'ama-rrwe';
    const userId = '09292';
    
    return this.amaService.chat(tenantId, userId, amaChatDto);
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
  chatStream(
    @Body() amaChatDto: AmaChatDto,
  ): Observable<any> {
    const tenantId = 'ama-rrwe';
    const userId = '09292';
    
    return this.amaService.chatStream(tenantId, userId, amaChatDto);
  }
}