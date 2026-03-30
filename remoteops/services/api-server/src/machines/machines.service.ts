import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Machine } from '../entities/machine.entity';

export type MachinePublicView = {
  id: string;
  hostname: string;
  osVersion: string | null;
  status: 'online' | 'offline';
  lastSeenAt: Date | null;
  accessMode: string;
};

@Injectable()
export class MachinesService {
  constructor(
    @InjectRepository(Machine)
    private readonly repo: Repository<Machine>,
  ) {}

  async upsertByHostname(
    hostname: string,
    osVersion: string | null,
  ): Promise<Machine> {
    const existing = await this.repo.findOne({ where: { hostname } });
    if (existing) {
      existing.osVersion = osVersion;
      return this.repo.save(existing);
    }
    const m = this.repo.create({
      hostname,
      osVersion,
      status: 'offline',
      accessMode: 'unattended_allowed',
    });
    return this.repo.save(m);
  }

  async markPresence(
    machineId: string,
    status: 'online' | 'offline',
    touchSeen = true,
  ): Promise<void> {
    const patch: Partial<Machine> = { status };
    if (touchSeen) patch.lastSeenAt = new Date();
    await this.repo.update({ id: machineId }, patch);
  }

  async touchHeartbeat(machineId: string): Promise<void> {
    await this.repo.update({ id: machineId }, { lastSeenAt: new Date() });
  }

  async listPublicView(
    isSocketOnline: (machineId: string) => boolean,
  ): Promise<MachinePublicView[]> {
    const rows = await this.repo.find({ order: { hostname: 'ASC' } });
    return rows.map((m) => ({
      id: m.id,
      hostname: m.hostname,
      osVersion: m.osVersion,
      status: isSocketOnline(m.id) ? 'online' : 'offline',
      lastSeenAt: m.lastSeenAt,
      accessMode: m.accessMode,
    }));
  }
}
