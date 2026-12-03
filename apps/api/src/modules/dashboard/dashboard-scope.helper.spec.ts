import { BadRequestException } from '@nestjs/common';
import { WorkOrderPriority, WorkOrderStatus } from '@ssm/shared-types';
import {
  buildDashboardMeta,
  classifyAgingBucket,
  parseReportBoundary,
  resolveDateRange,
} from './dashboard-scope.helper';

describe('dashboard-scope.helper', () => {
  describe('parseReportBoundary', () => {
    it('parses YYYY-MM-DD in Asia/Jakarta (+07:00) boundaries', () => {
      const start = parseReportBoundary('2026-12-01', 'start');
      const end = parseReportBoundary('2026-12-01', 'end');

      expect(start?.toISOString()).toBe('2026-11-30T17:00:00.000Z');
      expect(end?.toISOString()).toBe('2026-12-01T16:59:59.999Z');
    });

    it('returns null for empty or whitespace strings', () => {
      expect(parseReportBoundary(undefined, 'start')).toBeNull();
      expect(parseReportBoundary('   ', 'end')).toBeNull();
    });

    it('throws BadRequestException on invalid date string', () => {
      expect(() => parseReportBoundary('not-a-date', 'start')).toThrow(
        BadRequestException,
      );
    });
  });

  describe('buildDashboardMeta', () => {
    it('records Asia/Jakarta timezone and applied filters', () => {
      const range = resolveDateRange({ startDate: '2026-12-01' });
      const meta = buildDashboardMeta(
        {
          priority: WorkOrderPriority.HIGH,
          status: WorkOrderStatus.OPEN,
        },
        range,
        new Date('2026-12-03T00:00:00.000Z'),
      );

      expect(meta.timezone).toBe('Asia/Jakarta');
      expect(meta.generatedAt).toBe('2026-12-03T00:00:00.000Z');
      expect(meta.appliedFilters.priority).toBe(WorkOrderPriority.HIGH);
      expect(meta.appliedFilters.status).toBe(WorkOrderStatus.OPEN);
    });
  });

  describe('resolveDateRange', () => {
    it('throws BadRequestException when startDate is after endDate', () => {
      expect(() =>
        resolveDateRange({ startDate: '2026-12-10', endDate: '2026-12-01' }),
      ).toThrow(BadRequestException);
    });

    it('supports dateFrom/dateTo aliases', () => {
      const range = resolveDateRange({
        dateFrom: '2026-12-01',
        dateTo: '2026-12-02',
      });
      expect(range.startIso).toBe('2026-11-30T17:00:00.000Z');
      expect(range.endIso).toBe('2026-12-02T16:59:59.999Z');
    });
  });

  describe('classifyAgingBucket', () => {
    it('assigns mutually exclusive aging buckets', () => {
      expect(classifyAgingBucket(0)).toBe('0-1d');
      expect(classifyAgingBucket(1.9)).toBe('0-1d');
      expect(classifyAgingBucket(2)).toBe('2-3d');
      expect(classifyAgingBucket(3.9)).toBe('2-3d');
      expect(classifyAgingBucket(4)).toBe('4-7d');
      expect(classifyAgingBucket(7.9)).toBe('4-7d');
      expect(classifyAgingBucket(8)).toBe('8-14d');
      expect(classifyAgingBucket(14.9)).toBe('8-14d');
      expect(classifyAgingBucket(15)).toBe('>14d');
    });
  });
});
