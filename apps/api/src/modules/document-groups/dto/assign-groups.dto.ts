import { IsArray, IsUUID, ArrayNotEmpty } from 'class-validator';

export class AssignGroupsDto {
  @IsArray({ message: 'group_ids debe ser un array' })
  @ArrayNotEmpty({ message: 'Debe proporcionar al menos un ID de grupo' })
  @IsUUID('4', {
    each: true,
    message: 'Cada ID de grupo debe ser un UUID válido',
  })
  group_ids: string[];
}
