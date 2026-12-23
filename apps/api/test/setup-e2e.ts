// Runs before each e2e test file: points the API at the test database and a separate Redis database,
// never the development ones. Emails go to the development Mailpit, to the e2e.example.com domain only.
const testUrl =
  process.env['TEST_DATABASE_URL'] ??
  'postgresql://venturebridge:venturebridge@localhost:5433/venturebridge_test?schema=public';

process.env['NODE_ENV'] = 'test';
process.env['PORT'] = '3999'; // Required by AppConfig; the tests never open a port.
process.env['LOG_LEVEL'] = 'error';
process.env['DATABASE_URL'] = testUrl;
process.env['REDIS_URL'] = process.env['TEST_REDIS_URL'] ?? 'redis://localhost:6379/1';
process.env['WEB_APP_ORIGIN'] = 'http://localhost:4200';
process.env['EMAIL_TRANSPORT'] = 'smtp';
process.env['EMAIL_FROM'] = 'VentureBridge Global <no-reply@example.com>';
process.env['SMTP_HOST'] = 'localhost';
process.env['SMTP_PORT'] = '1025';
