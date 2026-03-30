import { Body, Controller, Post } from '@nestjs/common';
import { AgentsService } from './agents.service';
import { EnrollDto } from './dto/enroll.dto';

@Controller('agents')
export class AgentsController {
  constructor(private readonly agents: AgentsService) {}

  /** Enrôlement initial de l’agent (clé partagée + identité machine). */
  @Post('enroll')
  enroll(@Body() dto: EnrollDto) {
    return this.agents.enroll(dto);
  }
}
