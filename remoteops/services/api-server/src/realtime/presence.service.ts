import { Injectable } from '@nestjs/common';
import type { WebSocket } from 'ws';

@Injectable()
export class PresenceService {
  private readonly onlineAgents = new Set<string>();
  private readonly consoles = new Set<WebSocket>();
  /** Version monotonique des snapshots machines (logique type « live data » côté client). */
  private broadcastVersion = 0;

  registerConsole(ws: WebSocket): void {
    this.consoles.add(ws);
  }

  unregisterConsole(ws: WebSocket): void {
    this.consoles.delete(ws);
  }

  /** Envoie un message JSON à toutes les consoles connectées. */
  broadcastToConsoles(message: unknown): void {
    const raw = JSON.stringify(message);
    for (const ws of this.consoles) {
      if (ws.readyState === 1) ws.send(raw);
    }
  }

  setAgentOnline(machineId: string): void {
    this.onlineAgents.add(machineId);
  }

  setAgentOffline(machineId: string): void {
    this.onlineAgents.delete(machineId);
  }

  isAgentOnline(machineId: string): boolean {
    return this.onlineAgents.has(machineId);
  }

  nextPayloadVersion(): number {
    this.broadcastVersion += 1;
    return this.broadcastVersion;
  }
}
