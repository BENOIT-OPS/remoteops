import { IsString, MinLength } from 'class-validator';

export class EnrollDto {
  @IsString()
  @MinLength(8)
  enrollmentKey!: string;

  @IsString()
  @MinLength(1)
  hostname!: string;

  @IsString()
  osVersion!: string;
}
