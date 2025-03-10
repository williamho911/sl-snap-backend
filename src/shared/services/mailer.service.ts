import { Injectable, Logger } from '@nestjs/common';
import { SESClient, SendEmailCommand } from '@aws-sdk/client-ses';
import { ApiConfigService } from './api-config.service';
import {EmailTemplate} from "../../email-templates/templates";

import { readFile as fsReadFile } from 'fs/promises';
import { join } from 'path';

export const readFile = async (filePath: string): Promise<string> => {
  try {
    // Using process.cwd() which is the current working directory
    const filename = join(process.cwd(), filePath);
    console.log('filename', filename)
    return await fsReadFile(filename, 'utf-8');
  } catch (err) {
    throw err;
  }
};

export const injectVariablesToHTMLTemplate = async (
  template: string,
  variables: { [k: string]: string }
): Promise<string> => {
  let htmlString = await readFile(template)

  for (const [varName, value] of Object.entries(variables)) {
    htmlString = htmlString.replaceAll(`{{${varName}}}`, `${value}`)
  }

  return htmlString
}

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

  async sendEmail(recipients: string[]) {
    const fromEmail = 'stephen+no-reply@oozou.com';
    const to = recipients;
    const text = 'Demo';

    const variables = {
      LOGIN_OTP: "123456"
    };

    const registrationHTML = await injectVariablesToHTMLTemplate(
      EmailTemplate.LoginOTP,
      variables
    )

    const params = {
      Source: fromEmail,
      Destination: {
        ToAddresses: Array.isArray(to) ? to : [to],
      },
      Message: {
        Subject: {
          Data: 'Test',
          Charset: 'UTF-8',
        },
        Body: {
          Html: {
            Data: registrationHTML,
            Charset: 'UTF-8',
          },
          ...(text && {
            Text: {
              Data: text,
              Charset: 'UTF-8',
            },
          }),
        },
      },
    };

    const command = new SendEmailCommand(params);
    const result = await this.sesClient.send(command);

    this.logger.log(`Email sent successfully: ${result.MessageId}`);
    return true;
  }
}
