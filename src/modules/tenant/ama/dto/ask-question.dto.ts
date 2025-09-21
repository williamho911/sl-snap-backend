import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsArray,
  IsEnum,
  IsObject,
} from 'class-validator';
import { Type } from 'class-transformer';

export enum AmaModelProvider {
  GEMINI_25_PRO = 'gemini-2.5-pro',
  GEMINI_25_FLASH = 'gemini-2.5-flash',
  GPT5 = 'gpt-5',
  GPT5_MINI = 'gpt-5-mini',
  GPT5_NANO = 'gpt-5-nano',
  OPENAI = 'o3-mini',
  GROQ_LLAMA = 'meta-llama/llama-4-scout-17b-16e-instruct',
  GROQ_DEEPSEEK = 'deepseek-r1-distill-qwen-32b',
}

export enum AmaResponseFormat {
  JSON = 'JSON',
  TEXT = 'Text',
}

export class AskQuestionDto {
  @IsString()
  @IsNotEmpty()
  question: string;

  @IsOptional()
  @IsEnum(AmaModelProvider)
  model?: AmaModelProvider = AmaModelProvider.GEMINI_25_PRO;

  @IsOptional()
  @IsEnum(AmaResponseFormat)
  responseFormat?: AmaResponseFormat = AmaResponseFormat.JSON;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  classificationSchemaIds?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  documentIds?: string[];

  @IsOptional()
  @IsObject()
  context?: Record<string, any>;
}

export class AmaMessageDto {
  @IsString()
  @IsNotEmpty()
  role: 'user' | 'assistant';

  @IsString()
  @IsNotEmpty()
  content: string;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

export class AmaChatDto {
  @IsString()
  @IsNotEmpty()
  question: string;

  @IsOptional()
  @IsArray()
  @Type(() => AmaMessageDto)
  history?: AmaMessageDto[];

  @IsOptional()
  @IsEnum(AmaModelProvider)
  model?: AmaModelProvider = AmaModelProvider.GEMINI_25_PRO;

  @IsOptional()
  @IsEnum(AmaResponseFormat)
  responseFormat?: AmaResponseFormat = AmaResponseFormat.JSON;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  classificationSchemaIds?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  documentIds?: string[];

  @IsOptional()
  @IsObject()
  context?: Record<string, any>;

  @IsOptional()
  @IsString()
  answerStyle?: string;

  @IsOptional()
  @IsString()
  maxWorkersKey?: string;
}
