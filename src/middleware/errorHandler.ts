import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';

export interface ApiError extends Error {
  statusCode?: number;
  code?: string;
}

export const errorHandler = (
  error: any,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  console.error('Error:', error);

  let statusCode = 500;
  let message = 'Internal Server Error';
  let code = 'UNKNOWN_ERROR';

  if (error instanceof ZodError) {
    statusCode = 400;
    message = 'Validation Error';
    code = 'VALIDATION_ERROR';

    res.status(statusCode).json({
      error: {
        code,
        message,
        details: error.errors.map(err => ({
          path: err.path.join('.'),
          message: err.message,
          code: err.code
        })),
        timestamp: new Date().toISOString(),
        path: req.path
      }
    });
    return;
  }

  if (error.statusCode) {
    statusCode = error.statusCode;
  }

  if (error.message) {
    message = error.message;
  }

  if (error.code) {
    code = error.code;
  }

  if (error.message?.includes('not found')) {
    statusCode = 404;
    code = 'NOT_FOUND';
  }

  if (error.message?.includes('version conflict') || error.message?.includes('expected version')) {
    statusCode = 409;
    code = 'VERSION_CONFLICT';
  }

  if (error.message?.includes('database') || error.message?.includes('connection')) {
    statusCode = 503;
    code = 'SERVICE_UNAVAILABLE';
  }

  res.status(statusCode).json({
    error: {
      code,
      message,
      timestamp: new Date().toISOString(),
      path: req.path
    }
  });
};