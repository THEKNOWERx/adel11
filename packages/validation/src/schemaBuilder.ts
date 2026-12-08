/**
 * Zero-dependency Zod-compatible schema validation engine.
 * Conforms to Zod's safeParse API so applications and tests run seamlessly in all environments.
 */

export interface ValidationErrorItem {
  message: string;
  path: string[];
}

export interface ValidationSuccess<T> {
  success: true;
  data: T;
  error?: undefined;
}

export interface ValidationFailure {
  success: false;
  data?: undefined;
  error: {
    errors: ValidationErrorItem[];
  };
}

export type SafeParseResult<T> = ValidationSuccess<T> | ValidationFailure;

export abstract class BaseSchema<T> {
  protected _isOptional = false;
  protected _defaultValue?: T;
  protected _orSchema?: BaseSchema<any>;

  abstract _validate(value: unknown, path: string[]): { data?: T; errors: ValidationErrorItem[] };

  safeParse(value: unknown, path: string[] = []): SafeParseResult<T> {
    if (value === undefined || value === null) {
      if (this._defaultValue !== undefined) {
        return { success: true, data: this._defaultValue };
      }
      if (this._isOptional) {
        return { success: true, data: undefined as unknown as T };
      }
    }

    if (this._orSchema) {
      const mainResult = this._validate(value, path);
      if (mainResult.errors.length === 0) {
        return { success: true, data: mainResult.data as T };
      }
      const orResult = this._orSchema._validate(value, path);
      if (orResult.errors.length === 0) {
        return { success: true, data: orResult.data as T };
      }
      return { success: false, error: { errors: mainResult.errors } };
    }

    const { data, errors } = this._validate(value, path);
    if (errors.length > 0) {
      return { success: false, error: { errors } };
    }
    return { success: true, data: data as T };
  }

  parse(value: unknown): T {
    const res = this.safeParse(value);
    if (!res.success) {
      throw new Error(res.error.errors[0]?.message || 'Validation failed');
    }
    return res.data;
  }

  optional(): this {
    this._isOptional = true;
    return this;
  }

  default(val: T): this {
    this._defaultValue = val;
    return this;
  }

  or(other: BaseSchema<any>): this {
    this._orSchema = other;
    return this;
  }
}

export class StringSchema extends BaseSchema<string> {
  private _checks: Array<(val: string, path: string[]) => ValidationErrorItem | null> = [];

  _validate(value: unknown, path: string[]): { data?: string; errors: ValidationErrorItem[] } {
    if (typeof value !== 'string') {
      return {
        errors: [{ message: 'Expected string', path }],
      };
    }

    const errors: ValidationErrorItem[] = [];
    for (const check of this._checks) {
      const err = check(value, path);
      if (err) errors.push(err);
    }

    return { data: value, errors };
  }

  min(len: number, err?: { message: string } | string): this {
    const msg = typeof err === 'string' ? err : err?.message || `Minimum length is ${len}`;
    this._checks.push((val, path) => (val.length < len ? { message: msg, path } : null));
    return this;
  }

  max(len: number, err?: { message: string } | string): this {
    const msg = typeof err === 'string' ? err : err?.message || `Maximum length is ${len}`;
    this._checks.push((val, path) => (val.length > len ? { message: msg, path } : null));
    return this;
  }

  length(len: number, err?: { message: string } | string): this {
    const msg = typeof err === 'string' ? err : err?.message || `Length must be exactly ${len}`;
    this._checks.push((val, path) => (val.length !== len ? { message: msg, path } : null));
    return this;
  }

  regex(pattern: RegExp, err?: { message: string } | string): this {
    const msg = typeof err === 'string' ? err : err?.message || 'Invalid format';
    this._checks.push((val, path) => (!pattern.test(val) ? { message: msg, path } : null));
    return this;
  }

  refine(predicate: (val: string) => boolean, err?: { message: string } | string): this {
    const msg = typeof err === 'string' ? err : err?.message || 'Invalid value';
    this._checks.push((val, path) => (!predicate(val) ? { message: msg, path } : null));
    return this;
  }
}

export class BooleanSchema extends BaseSchema<boolean> {
  private _checks: Array<(val: boolean, path: string[]) => ValidationErrorItem | null> = [];

  _validate(value: unknown, path: string[]): { data?: boolean; errors: ValidationErrorItem[] } {
    if (typeof value !== 'boolean') {
      return {
        errors: [{ message: 'Expected boolean', path }],
      };
    }

    const errors: ValidationErrorItem[] = [];
    for (const check of this._checks) {
      const err = check(value, path);
      if (err) errors.push(err);
    }

    return { data: value, errors };
  }

  refine(predicate: (val: boolean) => boolean, err?: { message: string } | string): this {
    const msg = typeof err === 'string' ? err : err?.message || 'Invalid boolean value';
    this._checks.push((val, path) => (!predicate(val) ? { message: msg, path } : null));
    return this;
  }
}

export class EnumSchema<T extends string> extends BaseSchema<T> {
  protected _values: readonly T[];
  constructor(values: readonly T[]) {
    super();
    this._values = values;
  }

  _validate(value: unknown, path: string[]): { data?: T; errors: ValidationErrorItem[] } {
    if (typeof value !== 'string' || !this._values.includes(value as T)) {
      return {
        errors: [{ message: `Value must be one of: ${this._values.join(', ')}`, path }],
      };
    }
    return { data: value as T, errors: [] };
  }
}

export class LiteralSchema<T> extends BaseSchema<T> {
  protected _literalValue: T;
  constructor(literalValue: T) {
    super();
    this._literalValue = literalValue;
  }

  _validate(value: unknown, path: string[]): { data?: T; errors: ValidationErrorItem[] } {
    if (value !== this._literalValue) {
      return {
        errors: [{ message: `Expected literal value ${String(this._literalValue)}`, path }],
      };
    }
    return { data: value as T, errors: [] };
  }
}

export class ArraySchema<T> extends BaseSchema<T[]> {
  protected _elementSchema: BaseSchema<T>;
  constructor(elementSchema: BaseSchema<T>) {
    super();
    this._elementSchema = elementSchema;
  }

  _validate(value: unknown, path: string[]): { data?: T[]; errors: ValidationErrorItem[] } {
    if (!Array.isArray(value)) {
      return {
        errors: [{ message: 'Expected array', path }],
      };
    }

    const errors: ValidationErrorItem[] = [];
    const data: T[] = [];

    value.forEach((item, index) => {
      const res = this._elementSchema._validate(item, [...path, String(index)]);
      if (res.errors.length > 0) {
        errors.push(...res.errors);
      } else {
        data.push(res.data as T);
      }
    });

    return { data, errors };
  }
}

export class ObjectSchema<T extends Record<string, any>> extends BaseSchema<T> {
  protected _shape: Record<keyof T, BaseSchema<any>>;
  constructor(shape: Record<keyof T, BaseSchema<any>>) {
    super();
    this._shape = shape;
  }

  _validate(value: unknown, path: string[]): { data?: T; errors: ValidationErrorItem[] } {
    if (typeof value !== 'object' || value === null) {
      return {
        errors: [{ message: 'Expected object', path }],
      };
    }

    const errors: ValidationErrorItem[] = [];
    const resultObj: Record<string, any> = {};
    const inputObj = value as Record<string, unknown>;

    for (const key of Object.keys(this._shape)) {
      const fieldSchema = this._shape[key]!;
      const fieldValue = inputObj[key];
      const fieldPath = [...path, key];

      const res = fieldSchema.safeParse(fieldValue, fieldPath);
      if (!res.success) {
        errors.push(...res.error.errors);
      } else {
        resultObj[key] = res.data;
      }
    }

    return { data: resultObj as T, errors };
  }
}

/**
 * Zod-compatible namespace
 */
export const z = {
  string: () => new StringSchema(),
  boolean: () => new BooleanSchema(),
  enum: <T extends string>(values: readonly T[]) => new EnumSchema(values),
  literal: <T>(val: T) => new LiteralSchema(val),
  array: <T>(elementSchema: BaseSchema<T>) => new ArraySchema(elementSchema),
  object: <T extends Record<string, any>>(shape: Record<keyof T, BaseSchema<any>>) =>
    new ObjectSchema<T>(shape),
  infer: {} as any,
};
