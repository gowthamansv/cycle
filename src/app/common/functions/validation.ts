import { Type } from '@angular/core';
import { AbstractControl, FormControl, FormGroup, FormArray, ValidationErrors, ValidatorFn } from '@angular/forms';

export function passwordMatchValidator(
  passwordControlName: string = 'newPassword',
  confirmPasswordControlName: string = 'confirmPassword'
): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const passwordControl = group.get(passwordControlName);
    const confirmControl = group.get(confirmPasswordControlName);

    if (!passwordControl || !confirmControl) {
      return null;
    }

    const password = passwordControl.value ?? '';
    const confirmPassword = confirmControl.value ?? '';

    if (!confirmPassword) {
      return null;
    }

    return password === confirmPassword ? null : { passwordMismatch: true };
  };
}

function isRawTechnicalErrorText(text: string): boolean {
  if (!text || typeof text !== 'string') return false;
  const lower = text.toLowerCase();
  return (
    lower.includes('npgsql') ||
    lower.includes('postgres') ||
    lower.includes('sql') ||
    lower.includes('exception') ||
    lower.includes('stacktrace') ||
    lower.includes('nullreference') ||
    lower.includes('internal server error') ||
    lower.includes('object reference') ||
    lower.includes('http failure response') ||
    lower.includes('at system.') ||
    lower.includes('at microsoft.')
  );
}

export function extractSafeAuthErrorMessage(error: any, fallback: string): string {
  if (!error) {
    return fallback;
  }

  if (error.status === 0 || error.name === 'TimeoutError') {
    return 'Unable to connect to the server. Please check your network connection.';
  }

  const body = error.error;

  if (body && typeof body === 'object') {
    if (body.errors && typeof body.errors === 'object') {
      const firstKey = Object.keys(body.errors)[0];
      const firstErrors = firstKey ? body.errors[firstKey] : null;
      if (Array.isArray(firstErrors) && typeof firstErrors[0] === 'string' && !isRawTechnicalErrorText(firstErrors[0])) {
        return firstErrors[0];
      }
    }

    if (typeof body.message === 'string' && body.message.trim() && !isRawTechnicalErrorText(body.message)) {
      return body.message.trim();
    }

    if (typeof body.title === 'string' && body.title.trim() && !isRawTechnicalErrorText(body.title)) {
      return body.title.trim();
    }
  }

  if (typeof body === 'string' && body.trim() && !isRawTechnicalErrorText(body)) {
    return body.trim();
  }

  if (error.status >= 500) {
    return 'The server encountered an issue processing your request. Please try again later.';
  }

  if (error.status === 400 || error.status === 404 || error.status === 410 || error.status === 422) {
    return fallback;
  }

  return fallback;
}

export function getErrorMessages(errors: { [key: string]: any } | null, name?: string): string[] {
  const temp: string[] = [];
  const Title = name || 'Field';
  if (!errors) {
    return temp;
  }

  if (errors['required']) {
    temp.push(`${Title} is required.`);
  }
  if (errors['minlength']) {
    temp.push(
      `${Title} has to be at least ${errors['minlength'].requiredLength} characters long. Current Length: ${errors['minlength'].actualLength}`,
    );
  }
  if (errors['maxlength']) {
    temp.push(
      `${Title} can't be longer than ${errors['maxlength'].requiredLength} characters. Current Length: ${errors['maxlength'].actualLength}`,
    );
  }
  if (errors['min']) {
    temp.push(`${Title} can't be less than ${errors['min'].min}`);
  }
  if (errors['max']) {
    temp.push(`${Title} can't be greater than ${errors['max'].max}`);
  }

  if (errors['pattern']) {
    temp.push(`${Title} doesn't match the required pattern.`);
    const patternResult = errors['pattern'];
  }
  return temp;
}

export function markAllControlsAsDirty(abstractControls: AbstractControl[]): void {
  abstractControls.forEach((abstractControl) => {
    if (abstractControl instanceof FormControl) {
      (abstractControl as FormControl).markAsDirty({ onlySelf: true });
    } else if (abstractControl instanceof FormGroup) {
      markAllControlsAsDirty(Object.values((abstractControl as FormGroup).controls));
    } else if (abstractControl instanceof FormArray) {
      markAllControlsAsDirty((abstractControl as FormArray).controls);
    }
  });
}

export function formatDateObject(data: any) {
  if (data) {
    Object.keys(data).forEach((key) => {
      if (
        key.toLowerCase().includes('date') ||
        key.toLowerCase().includes('createdat') ||
        key.toLowerCase().includes('editedat')
      ) {
        data[key] = data[key] ? new Date(data[key]) : null;
      }
    });
  }
  return data;
}
