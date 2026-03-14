/**
 * DomainException — Base class for all domain-layer exceptions.
 *
 * All custom business exceptions extend this class so that the global
 * DomainExceptionFilter can catch them in one place using @Catch(DomainException).
 * Each subclass provides a machine-readable `errorCode` alongside the
 * human-readable message, which is useful for client-side error handling.
 */
export abstract class DomainException extends Error {
  constructor(
    message: string,
    public readonly errorCode: string,
    public readonly statusCode: number,
  ) {
    super(message);
    this.name = this.constructor.name;
    // Restore prototype chain — required when extending built-in Error in TS
    Object.setPrototypeOf(this, new.target.prototype);
  }
}
