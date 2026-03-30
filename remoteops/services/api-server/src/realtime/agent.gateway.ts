import { Logger } from '@nestjs/common';
import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  WebSocketGateway,
} from '@nestjs/websockets';
import type { IncomingMessage } from 'http';
import type { WebSocket } from 'ws';
import { ActivityService } from '../activity/activity.service';
import { AgentsService } from '../agents/agents.service';
import { MachinesService } from '../machines/machines.service';
import { PresenceService } from './presence.service';
import { ConsoleGateway } from './console.gateway';

type AgentSocket = WebSocket & { machineId?: string };

@WebSocketGateway({
  path: '/ws/agent',
  transports: ['websocket'],
})
export class AgentGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly log = new Logger(AgentGateway.name);

  constructor(
    private readonly agents: AgentsService,
    private readonly machines: MachinesService,
    private readonly presence: PresenceService,
    private readonly activity: ActivityService,
    private readonly consoleGateway: ConsoleGateway,
  ) {}

  async handleConnection(client: AgentSocket, req: IncomingMessage) {
    try {
      const token = this.extractToken(req);
      if (!token) {
        client.close(4001, 'missing_token');
        return;
      }
      const { machineId } = await this.agents.verifyAgentToken(token);
      client.machineId = machineId;

      this.presence.setAgentOnline(machineId);
      await this.machines.markPresence(machineId, 'online', true);
      await this.activity.record('agent.presence.online', { machineId });

      client.on('message', async (raw) => {
        try {
          const msg = JSON.parse(String(raw)) as { type?: string };
          if (msg.type === 'heartbeat') {
            await this.machines.touchHeartbeat(machineId);
          }
        } catch {
          /* ignore */
        }
      });

      await this.consoleGateway.broadcastMachines();
      this.log.log(`Agent connecté ${machineId}`);
    } catch (e) {
      this.log.warn(`Connexion agent refusée: ${(e as Error).message}`);
      client.close(4002, 'unauthorized');
    }
  }

  async handleDisconnect(client: AgentSocket) {
    const machineId = client.machineId;
    if (!machineId) return;

    this.presence.setAgentOffline(machineId);
    await this.machines.markPresence(machineId, 'offline', false);
    await this.activity.record('agent.presence.offline', { machineId });
    await this.consoleGateway.broadcastMachines();
    this.log.log(`Agent déconnecté ${machineId}`);
  }

  private extractToken(req: IncomingMessage): string | null {
    const u = req.url;
    if (!u) return null;
    const q = u.includes('?') ? u.split('?')[1] : '';
    const params = new URLSearchParams(q);
    return params.get('token');
  }
}
