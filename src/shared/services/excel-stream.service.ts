import { Injectable } from '@nestjs/common';
import * as XLSX from 'xlsx';
import { Readable } from 'stream';

@Injectable()
export class ExcelStreamService {
  constructor() {}

  async streamToBuffer(stream: Readable): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const chunks: Buffer[] = [];
      stream.on('data', (chunk) => chunks.push(chunk));
      stream.on('end', () => resolve(Buffer.concat(chunks)));
      stream.on('error', reject);
    });
  }

  async processExcelFromS3(stream: any): Promise<any[]> {
    const buffer = await this.streamToBuffer(stream);
    const workbook = XLSX.read(buffer, { type: 'buffer' });
    if(workbook.SheetNames[0]) {
      const worksheet = workbook.Sheets[workbook?.SheetNames[0]];
      if(worksheet)
        return XLSX.utils.sheet_to_json(worksheet);
    }

    throw new Error('No sheet found in the Excel file.');
  }
}
