import { Controller, Get } from '@nestjs/common';

@Controller()
export class AppController {
  @Get()
  getHealth() {
    return {
      status: 'ok',
      app: 'Hunter - Upwork Proposal Generator',
      version: '1.0.0',
    };
  }
}
