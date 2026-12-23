/** The signed-in member behind a request, attached by SessionGuard. */
export interface SessionActor {
  userId: string;
  sessionId: string;
  emailVerified: boolean;
}

declare module 'express-serve-static-core' {
  interface Request {
    vbActor?: SessionActor;
  }
}
