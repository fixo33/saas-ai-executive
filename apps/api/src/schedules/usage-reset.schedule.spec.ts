import { Test, TestingModule } from '@nestjs/testing';
import { UsageResetSchedule } from './usage-reset.schedule';
import { UsageResetService } from '../modules/usage/usage-reset.service';

describe('UsageResetSchedule', () => {
  let schedule: UsageResetSchedule;
  let usageResetService: UsageResetService;

  const mockUsageResetService = {
    performMonthlyReset: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsageResetSchedule,
        {
          provide: UsageResetService,
          useValue: mockUsageResetService,
        },
      ],
    }).compile();

    schedule = module.get<UsageResetSchedule>(UsageResetSchedule);
    usageResetService = module.get<UsageResetService>(UsageResetService);
  });

  describe('handleMonthlyReset', () => {
    it('should call performMonthlyReset and log success', async () => {
      const mockResult = {
        total_tenants_reset: 5,
        reset_date: new Date(),
        details: [
          {
            tenant_id: 'tenant-1',
            company_name: 'Test Company',
            previous_count: 100,
            reset_timestamp: new Date(),
          },
        ],
      };

      mockUsageResetService.performMonthlyReset.mockResolvedValue(mockResult);

      await schedule.handleMonthlyReset();

      expect(usageResetService.performMonthlyReset).toHaveBeenCalled();
    });

    it('should handle service errors gracefully', async () => {
      const error = new Error('Service error');
      mockUsageResetService.performMonthlyReset.mockRejectedValue(error);

      await schedule.handleMonthlyReset(); // Should not throw

      expect(usageResetService.performMonthlyReset).toHaveBeenCalled();
    });

    it('should log when no tenants require reset', async () => {
      const mockResult = {
        total_tenants_reset: 0,
        reset_date: new Date(),
        details: [],
      };

      mockUsageResetService.performMonthlyReset.mockResolvedValue(mockResult);

      await schedule.handleMonthlyReset();

      expect(usageResetService.performMonthlyReset).toHaveBeenCalled();
    });
  });

  describe('verifyResetDates', () => {
    it('should log verification completion', async () => {
      await schedule.verifyResetDates();
      // No assertions needed - this is a placeholder method
      // The test ensures it doesn't throw errors
    });
  });
});
