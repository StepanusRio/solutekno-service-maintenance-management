import { DataSource, EntityManager } from 'typeorm';
import { WorkOrderNumberService } from './work-order-number.service';

describe('WorkOrderNumberService', () => {
  it('formats sequence value as WO-YYYY-000001', async () => {
    const mockManager = {
      query: jest.fn().mockResolvedValue([{ nextval: '42' }]),
    } as unknown as EntityManager;
    const mockDataSource = { manager: mockManager } as unknown as DataSource;

    const service = new WorkOrderNumberService(mockDataSource);
    const result = await service.generate();
    const year = new Date().getUTCFullYear();

    expect(result).toBe(`WO-${year}-000042`);
    expect(mockManager.query).toHaveBeenCalledWith(
      `SELECT nextval('work_order_number_seq') AS nextval`,
    );
  });

  it('uses the provided transactional EntityManager when passed', async () => {
    const defaultManager = { query: jest.fn() } as unknown as EntityManager;
    const txManager = {
      query: jest.fn().mockResolvedValue([{ nextval: '7' }]),
    } as unknown as EntityManager;
    const mockDataSource = { manager: defaultManager } as unknown as DataSource;

    const service = new WorkOrderNumberService(mockDataSource);
    const result = await service.generate(txManager);
    const year = new Date().getUTCFullYear();

    expect(result).toBe(`WO-${year}-000007`);
    expect(txManager.query).toHaveBeenCalledTimes(1);
    expect(defaultManager.query).not.toHaveBeenCalled();
  });
});
