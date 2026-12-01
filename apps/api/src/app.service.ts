import { Injectable } from '@nestjs/common';
import { HealthCheckResponse } from '@ssm/shared-types';

@Injectable()
export class AppService {
  getHealth(): HealthCheckResponse {
    return {
      status: 'ok',
      service: '@ssm/api',
      timestamp: new Date().toISOString(),
    };
  }
}
