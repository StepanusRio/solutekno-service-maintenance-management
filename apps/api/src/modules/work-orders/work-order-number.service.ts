import { Injectable } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';

@Injectable()
export class WorkOrderNumberService {
  constructor(private readonly dataSource: DataSource) {}

  /**
   * Generates a concurrency-safe display number (e.g. WO-2026-000001)
   * backed by the PostgreSQL `work_order_number_seq` sequence.
   */
  async generate(manager?: EntityManager): Promise<string> {
    const runner = manager ?? this.dataSource.manager;
    const result = await runner.query<Array<{ nextval: string }>>(
      `SELECT nextval('work_order_number_seq') AS nextval`,
    );
    const seq = Number.parseInt(result[0].nextval, 10);
    const year = new Date().getUTCFullYear();
    return `WO-${year}-${String(seq).padStart(6, '0')}`;
  }
}
