import { Controller, Get, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { MachinesService } from './machines.service';
import { PresenceService } from '../realtime/presence.service';

@Controller('machines')
@UseGuards(JwtAuthGuard)
export class MachinesController {
  constructor(
    private readonly machines: MachinesService,
    private readonly presence: PresenceService,
  ) {}

  @Get()
  async list() {
    return this.machines.listPublicView((id) => this.presence.isAgentOnline(id));
  }
}
