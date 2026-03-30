import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ActivityLog } from '../entities/activity-log.entity';

@Injectable()
export class ActivityService {
  constructor(
    @InjectRepository(ActivityLog)
    private readonly logs: Repository<ActivityLog>,
  ) {}

  async record(
    action: string,
    opts?: {
      meta?: Record<string, unknown>;
      userId?: string;
      machineId?: string;
    },
  ): Promise<void> {
    await this.logs.save({
      action,
      meta: opts?.meta ?? null,
      userId: opts?.userId ?? null,
      machineId: opts?.machineId ?? null,
    });
  }

  async recent(limit = 100): Promise<ActivityLog[]> {
    return this.logs.find({
      order: { createdAt: 'DESC' },
      take: limit,
    });
  }
}
