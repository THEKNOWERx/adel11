'use client';

import { useState, useEffect, useCallback, useRef } from 'react';

export interface QueryResult<T> {
  data: T | null;
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
}

// In-memory global cache
const globalCache = new Map<string, { data: unknown; timestamp: number }>();

type QueryKey = string | (string | number | boolean | undefined)[];

interface QueryOptions {
  enabled?: boolean;
  staleTime?: number; // ms
  refetchInterval?: number; // ms
}

export interface UseQueryObjectOptions<T> extends QueryOptions {
  queryKey: QueryKey;
  queryFn: () => Promise<T>;
}

export function useQuery<T>(options: UseQueryObjectOptions<T>): QueryResult<T>;
export function useQuery<T>(
  queryKey: QueryKey,
  queryFn: () => Promise<T>,
  options?: QueryOptions,
): QueryResult<T>;
export function useQuery<T>(
  keyOrOptions: QueryKey | UseQueryObjectOptions<T>,
  maybeQueryFn?: () => Promise<T>,
  maybeOptions?: QueryOptions,
): QueryResult<T> {
  const isObjectForm = typeof keyOrOptions === 'object' && !Array.isArray(keyOrOptions);
  const queryKey: QueryKey = isObjectForm ? keyOrOptions.queryKey : keyOrOptions;
  const queryFn = (isObjectForm ? keyOrOptions.queryFn : maybeQueryFn) as () => Promise<T>;
  const options: QueryOptions | undefined = isObjectForm ? keyOrOptions : maybeOptions;
  const key = Array.isArray(queryKey) ? queryKey.join(':') : queryKey;
  const enabled = options?.enabled !== false;
  const staleTime = options?.staleTime ?? 30000;

  const [data, setData] = useState<T | null>(() => {
    const cached = globalCache.get(key);
    if (cached && Date.now() - cached.timestamp < staleTime) {
      return cached.data as T;
    }
    return null;
  });

  const [isLoading, setIsLoading] = useState<boolean>(() => !data);
  const [isError, setIsError] = useState<boolean>(false);
  const [error, setError] = useState<Error | null>(null);
  const isMounted = useRef(true);

  const executeFetch = useCallback(async () => {
    if (!enabled) return;

    try {
      setIsLoading(true);
      setIsError(false);
      setError(null);

      const result = await queryFn();
      if (isMounted.current) {
        setData(result);
        globalCache.set(key, { data: result, timestamp: Date.now() });
      }
    } catch (err: unknown) {
      if (isMounted.current) {
        setIsError(true);
        setError(err instanceof Error ? err : new Error('Query execution failed'));
      }
    } finally {
      if (isMounted.current) {
        setIsLoading(false);
      }
    }
  }, [key, enabled, queryFn]);

  useEffect(() => {
    isMounted.current = true;
    executeFetch();

    let intervalId: NodeJS.Timeout | undefined;
    if (options?.refetchInterval && options.refetchInterval > 0) {
      intervalId = setInterval(executeFetch, options.refetchInterval);
    }

    return () => {
      isMounted.current = false;
      if (intervalId) clearInterval(intervalId);
    };
  }, [executeFetch, options?.refetchInterval]);

  return {
    data,
    isLoading,
    isError,
    error,
    refetch: executeFetch,
  };
}

interface MutationCallbacks<TData, TVariables> {
  onSuccess?: (data: TData, variables: TVariables) => void;
  onError?: (error: Error, variables: TVariables) => void;
}

export interface UseMutationObjectOptions<TData, TVariables> extends MutationCallbacks<
  TData,
  TVariables
> {
  mutationFn: (variables: TVariables) => Promise<TData>;
}

export interface MutationResult<TData, TVariables> {
  mutate: (variables: TVariables) => Promise<TData>;
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
}

export function useMutation<TData, TVariables = void>(
  options: UseMutationObjectOptions<TData, TVariables>,
): MutationResult<TData, TVariables>;
export function useMutation<TData, TVariables = void>(
  mutationFn: (variables: TVariables) => Promise<TData>,
  options?: MutationCallbacks<TData, TVariables>,
): MutationResult<TData, TVariables>;
export function useMutation<TData, TVariables = void>(
  fnOrOptions:
    ((variables: TVariables) => Promise<TData>) | UseMutationObjectOptions<TData, TVariables>,
  maybeOptions?: MutationCallbacks<TData, TVariables>,
): MutationResult<TData, TVariables> {
  const mutationFn = typeof fnOrOptions === 'function' ? fnOrOptions : fnOrOptions.mutationFn;
  const options = typeof fnOrOptions === 'function' ? maybeOptions : fnOrOptions;
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const mutate = async (variables: TVariables) => {
    setIsLoading(true);
    setIsError(false);
    setError(null);

    try {
      const data = await mutationFn(variables);
      setIsLoading(false);
      options?.onSuccess?.(data, variables);
      return data;
    } catch (err: unknown) {
      setIsLoading(false);
      setIsError(true);
      const errorObj = err instanceof Error ? err : new Error('Mutation failed');
      setError(errorObj);
      options?.onError?.(errorObj, variables);
      throw errorObj;
    }
  };

  return {
    mutate,
    isLoading,
    isError,
    error,
  };
}
