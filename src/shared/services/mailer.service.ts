import { Injectable, Logger } from '@nestjs/common';
import { SESClient, SendEmailCommand } from '@aws-sdk/client-ses';
import { ApiConfigService } from './api-config.service';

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
            Data: '',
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
