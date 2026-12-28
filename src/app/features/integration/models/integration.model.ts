export type ServiceConsumer = 'AMS' | 'LMS';

export interface ConsumerStatus {
  consumer: ServiceConsumer;
  lastSuccessfulReadAt: string | null;
  totalRequests: number;
  successfulRequests: number;
  failedRequests: number;
}

export interface IntegrationStatusResponse {
  consumers: ConsumerStatus[];
}

export interface IntegrationAccessLogResponse {
  id: string;
  occurredAt: string;
  caller: string | null;
  operation: string;
  correlationId: string;
  httpStatus: number;
  code: string | null;
  snapshotId: string | null;
  recordCount: number;
  durationMs: number;
}

export type AccessLogQuery = {
  correlationId?: string;
  caller?: string;
  operation?: string;
  httpStatus?: string;
  from?: string;
  to?: string;
  page?: number;
  size?: number;
  sort?: string;
};
