import { Injectable, Logger } from '@nestjs/common';
import { createTransport, Transporter } from 'nodemailer';
import pkg from 'aws-sdk';
const { SES } = pkg;

@Injectable()
export class MailerService {
  private readonly logger = new Logger(MailerService.name);
  private AWS_SES: SES;
  private transporter: Transporter;
  private sender;

  constructor() {
    this.logger.log('Mailer Service');

    this.sender = 'stephen@oozou.com';
    this.AWS_SES = new SES({
      region: process.env.AWS_REGION || 'ap-southeast-1',
    });
    this.transporter = createTransport({
      SES: this.AWS_SES,
    });
  }

  sendSesWithHTML() {
    const senderName = 'Stephen';
    const sendNotificationEmail = {
      from: `"${senderName}" <${this.sender}>`,
      to: `stephen@oozou.com`,
      html: '',
      text: 'test 123',
      subject: 'testing',
    };

    if (!this.transporter) {
      this.logger.debug(
        'sendSesWithHTML Transporter not available. Email: \n',
        JSON.stringify(sendNotificationEmail),
      );

      return undefined;
    }

    return this.transporter
      .sendMail(sendNotificationEmail)
      .catch((error: any) => {
        throw new Error(error.message);
      });
  }
}
