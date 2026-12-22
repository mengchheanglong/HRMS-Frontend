import { Pipe, PipeTransform } from '@angular/core';
import { codeLabel } from '../../../shared/utils/labels';
import { DocumentRequestResponse } from '../models/selfservice.model';

/** The requested document, using the employee's own words for "Other". */
export function requestLabel(
  request: Pick<DocumentRequestResponse, 'type' | 'otherTypeText'>,
): string {
  return request.type === 'OTHER' && request.otherTypeText
    ? request.otherTypeText
    : codeLabel(request.type);
}

@Pipe({ name: 'hrmsRequestLabel' })
export class RequestLabelPipe implements PipeTransform {
  transform = requestLabel;
}
