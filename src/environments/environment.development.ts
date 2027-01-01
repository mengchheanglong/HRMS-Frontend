import { demo } from './demo';
import { MockEndpoint } from '../app/core/interceptors/mock.interceptor';
import { FEATURE_MOCKS } from './mocks';

/** Set to true to answer API calls from features/<feature>/mocks. Do not commit the change. */
const useMocks: boolean = false;

export const environment = {
  production: false,
  demo,
  mocks: (useMocks ? FEATURE_MOCKS : []) as MockEndpoint[],
};
