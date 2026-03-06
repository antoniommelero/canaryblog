/**
 * Structured error types for consistent API responses
 */

export interface ValidationError {
  field: string;
  message: string;
  value?: any;
}

export interface ApiError {
  code: string;
  message: string;
  details?: ValidationError[] | object;
}

/**
 * Validate email format
 */
export function validateEmail(email: string): string | null {
  if (!email || !email.trim()) {
    return 'Email is required';
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return 'Invalid email format';
  }

  return null;
}

/**
 * Validate tag format
 */
export function validateTag(tag: string): string | null {
  if (!tag || !tag.trim()) {
    return 'Tag cannot be empty';
  }

  if (!/^[a-z0-9-]+$/i.test(tag)) {
    return 'Tags must contain only alphanumeric characters and hyphens';
  }

  return null;
}

/**
 * Validate tags array
 */
export function validateTags(
  tags: any,
  max: number
): { valid: boolean; error?: string } {
  if (!Array.isArray(tags)) {
    return { valid: false, error: 'Tags must be an array' };
  }

  if (tags.length > max) {
    return {
      valid: false,
      error: `Too many tags. Maximum is ${max}`,
    };
  }

  for (const tag of tags) {
    const error = validateTag(tag);
    if (error) {
      return { valid: false, error };
    }
  }

  return { valid: true };
}

/**
 * Format API error response
 */
export function formatErrorResponse(
  code: string,
  message: string,
  details?: ValidationError[] | object
): { error: ApiError; success: boolean } {
  return {
    error: {
      code,
      message,
      ...(details && { details }),
    },
    success: false,
  };
}