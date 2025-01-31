import { ApiProperty } from '@nestjs/swagger';

export class SignInResponse {
  @ApiProperty({
    description: 'Text',
    example:
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJGOUQ3NDIzRS1GMzZCLTE0MTAtODA4NC0wMDRDMTU5NzVFMjEiLCJ1c2VyTG9naW4iOiJhZG1pbiIsImlhdCI6MTYzOTM5NDAwMSwiZXhwIjoxNjM5NDM3MjAxfQ.EXePkxTh97W_jh5dA_V3p-nabj31Y7VUvtQ2CcPseG4',
  })
  accessToken!: string;
}
