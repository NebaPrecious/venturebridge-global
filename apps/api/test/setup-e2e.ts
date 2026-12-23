// Runs before each e2e test file: points the API at the test database (never the development one).
const testUrl =
  process.env['TEST_DATABASE_URL'] ??
  'postgresql://venturebridge:venturebridge@localhost:5433/venturebridge_test?schema=public';

process.env['NODE_ENV'] = 'test';
process.env['PORT'] = '3999'; // Required by AppConfig; the tests never open a port.
process.env['LOG_LEVEL'] = 'error';
process.env['DATABASE_URL'] = testUrl;
