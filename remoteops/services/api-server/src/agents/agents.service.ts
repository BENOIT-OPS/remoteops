import {
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { ActivityService } from '../activity/activity.service';
import { MachinesService } from '../machines/machines.service';
import type { EnrollDto } from './dto/enroll.dto';

@Injectable()
export class AgentsService {
  constructor(
    private readonly config: ConfigService,
    private readonly machines: MachinesService,
    private readonly activity: ActivityService,
    private readonly jwt: JwtService,
  ) {}

  async enroll(dto: EnrollDto) {
    const expected = this.config.getOrThrow<string>('AGENT_ENROLLMENT_KEY');
    if (dto.enrollmentKey !== expected) {
      throw new ForbiddenException('Clé d’enrôlement invalide');
    }

    const machine = await this.machines.upsertByHostname(
      dto.hostname,
      dto.osVersion,
    );

    const token = await this.jwt.signAsync(
      { sub: machine.id, typ: 'agent' },
      { expiresIn: '365d' },
    );

    await this.activity.record('agent.enrolled', {
      machineId: machine.id,
      meta: { hostname: machine.hostname },
    });

    return {
      machineId: machine.id,
      token,
      apiBaseUrl: null as string | null,
    };
  }

  async verifyAgentToken(token: string): Promise<{ machineId: string }> {
    try {
      const payload = await this.jwt.verifyAsync<{
        sub: string;
        typ?: string;
      }>(token);
      if (payload.typ !== 'agent' || !payload.sub) {
        throw new UnauthorizedException();
      }
      return { machineId: payload.sub };
    } catch {
      throw new UnauthorizedException('Jeton agent invalide');
    }
  }

  async verifyTechnicianToken(token: string): Promise<{
    userId: string;
    email: string;
    role: string;
  }> {
    try {
      const payload = await this.jwt.verifyAsync<{
        sub: string;
        email: string;
        role: string;
        typ?: string;
      }>(token);
      if (payload.typ === 'agent') throw new UnauthorizedException();
      return {
        userId: payload.sub,
        email: payload.email,
        role: payload.role,
      };
    } catch {
      throw new UnauthorizedException('Jeton technicien invalide');
    }
  }
}
