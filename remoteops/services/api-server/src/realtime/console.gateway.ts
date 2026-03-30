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

type ConsoleSocket = WebSocket & { userId?: string };

@WebSocketGateway({
  path: '/ws/console',
  transports: ['websocket'],
})
export class ConsoleGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly log = new Logger(ConsoleGateway.name);

  constructor(
    private readonly agents: AgentsService,
    private readonly machines: MachinesService,
    private readonly presence: PresenceService,
    private readonly activity: ActivityService,
  ) {}

  async handleConnection(client: ConsoleSocket, req: IncomingMessage) {
    try {
      const token = this.extractToken(req);
      if (!token) {
        client.close(4001, 'missing_token');
        return;
      }
      const user = await this.agents.verifyTechnicianToken(token);
      client.userId = user.userId;

      this.presence.registerConsole(client);
      await this.activity.record('technician.console.ws', {
        userId: user.userId,
        meta: { email: user.email },
      });

      const snapshot = await this.machines.listPublicView((id) =>
        this.presence.isAgentOnline(id),
      );
      const payloadVersion = this.presence.nextPayloadVersion();
      client.send(
        JSON.stringify({
          event: 'machines:initial',
          data: snapshot,
          payloadVersion,
          serverTime: Date.now(),
        }),
      );

      this.log.log(`Console connectée ${user.email}`);
    } catch (e) {
      this.log.warn(`Console refusée: ${(e as Error).message}`);
      client.close(4002, 'unauthorized');
    }
  }

  handleDisconnect(client: ConsoleSocket) {
    this.presence.unregisterConsole(client);
    this.log.log(`Console déconnectée ${client.userId ?? ''}`);
  }

  /** Appelé quand la présence des agents change (liste complète, MVP). */
  async broadcastMachines(): Promise<void> {
    const snapshot = await this.machines.listPublicView((id) =>
      this.presence.isAgentOnline(id),
    );
    const payloadVersion = this.presence.nextPayloadVersion();
    this.presence.broadcastToConsoles({
      event: 'machines:update',
      data: snapshot,
      payloadVersion,
      serverTime: Date.now(),
    });
  }

  private extractToken(req: IncomingMessage): string | null {
    const u = req.url;
    if (!u) return null;
    const q = u.includes('?') ? u.split('?')[1] : '';
    const params = new URLSearchParams(q);
    return params.get('token');
  }
}
