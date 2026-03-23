import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { catchError, throwError, retry, timer } from 'rxjs';

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const snackBar = inject(MatSnackBar);

  return next(req).pipe(
    retry({
      count: 2,
      delay: (error, retryCount) => {
        // Only retry on 5xx server errors or network failures (status 0)
        if (error.status > 0 && error.status < 500) throw error;
        return timer(1000 * retryCount); // 1s, 2s exponential backoff
      },
    }),
    catchError((error) => {
      const message = error?.error?.error || getDefaultMessage(error.status);
      snackBar.open(message, 'Dismiss', { duration: 4000 });
      return throwError(() => error);
    })
  );
};

function getDefaultMessage(status: number): string {
  switch (status) {
    case 400: return 'Invalid request. Please check your input.';
    case 403: return 'You don\'t have permission to do that.';
    case 404: return 'The requested resource was not found.';
    case 500: return 'Server error. Please try again later.';
    default: return 'Something went wrong. Please try again.';
  }
}
