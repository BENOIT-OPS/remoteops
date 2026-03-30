import { Module } from '@nestjs/common';
import { ActivityModule } from '../activity/activity.module';
import { AgentsModule } from '../agents/agents.module';
import { MachinesModule } from '../machines/machines.module';
import { AgentGateway } from './agent.gateway';
import { ConsoleGateway } from './console.gateway';

@Module({
  imports: [MachinesModule, ActivityModule, AgentsModule],
  providers: [ConsoleGateway, AgentGateway],
})
export class RealtimeModule {}
