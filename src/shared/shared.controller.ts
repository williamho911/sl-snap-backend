import { Controller, Get } from '@nestjs/common';
import { Public } from '../common/decorators/public.decorator';

@Controller('shared')
export class SharedController {
  constructor() {}

  @Get()
  @Public()
  test() {
    return 'success!!!';
  }
}

@Controller('health')
export class HealthController {
  constructor() {}

  @Get()
  @Public()
  test() {
    return 'success!!!';
  }
}
