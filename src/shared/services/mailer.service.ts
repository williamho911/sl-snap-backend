import { Injectable, Logger } from '@nestjs/common';
import { SESClient, SendEmailCommand } from '@aws-sdk/client-ses';
import { ApiConfigService } from './api-config.service';

import { readFile as fsReadFile } from 'fs/promises';
import { join } from 'path';

export const readFile = async (filePath: string): Promise<string> => {
  try {
    // Using process.cwd() which is the current working directory
    const filename = join(process.cwd(), filePath);
    return await fsReadFile(filename, 'utf-8');
  } catch (err) {
    throw err;
  }
};

const escapeHtml = (unsafe: string): string =>
  unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');

export const injectVariablesToHTMLTemplate = async (
  template: string,
  variables: { [k: string]: string },
): Promise<string> => {
  let htmlString = await readFile(template);

  for (const [varName, value] of Object.entries(variables)) {
    htmlString = htmlString.replaceAll(`{{${varName}}}`, escapeHtml(value));
  }

  return htmlString;
};

@Injectable()
export class MailerService {
  private readonly logger = new Logger(MailerService.name);
  private readonly sesClient: SESClient;

  constructor(private readonly configService: ApiConfigService) {
    this.sesClient = new SESClient([
      {
        region: 'ap-southeast-1',
        credentials: { ...this.configService.awsConfig },
      },
    ]);
  }

  async sendEmail(sendTo: string | string[], content: string, subject: string) {
    const fromEmail = this.configService.sesSender;
    const isTestingEnv = this.configService.isTest;
    if (isTestingEnv) return;

    const params = {
      Source: fromEmail,
      Destination: {
        ToAddresses: Array.isArray(sendTo) ? sendTo : [sendTo],
      },
      Message: {
        Subject: {
          Data: subject,
          Charset: 'UTF-8',
        },
        Body: {
          Html: {
            Data: content,
            Charset: 'UTF-8',
          },
        },
      },
    };

    if (this.configService.isDevelopment) {
      this.logger.log('Development mode - email not sent. Email params:');
      this.logger.log(params);
      return;
    }

    try {
      const command = new SendEmailCommand(params);
      const result = await this.sesClient.send(command);
      this.logger.log(
        `Email sent successfully to ${JSON.stringify(sendTo)}. MessageId: ${result.MessageId}`,
      );
      return;
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      this.logger.error(
        `Failed to send email to ${JSON.stringify(sendTo)}: ${err.message}`,
        err.stack,
      );
      throw error;
    }
  }
}
