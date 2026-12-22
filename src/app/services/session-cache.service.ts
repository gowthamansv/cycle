import { Injectable } from '@angular/core';
import { EMPTY, Observable, catchError, finalize, of, shareReplay, switchMap, tap, throwError } from 'rxjs';

interface CacheEntry<T> {
  value: T;
  generation: number;
}

interface InFlightEntry<T> {
  obs$: Observable<T>;
  generation: number;
  valid: boolean;
}

@Injectable({
  providedIn: 'root',
})
export class SessionCacheService {
  private generation = 0;
  private scopeKey = 'anonymous';
  private cache = new Map<string, CacheEntry<unknown>>();
  private inFlight = new Map<string, InFlightEntry<unknown>>();
  private dirtyFlags = new Set<string>();

  /**
   * Updates the active identity/role/facility/permission scope.
   * Clears all cached entries synchronously if the scope changes.
   */
  setScope(
    userId?: string | null,
    role?: string | null,
    facility?: string | null,
    permissionsKey?: string | null
  ): void {
    const nextScope = `${userId || 'anon'}:${(role || 'none').toLowerCase()}:${facility || 'default'}:${permissionsKey || 'default'}`;
    if (nextScope !== this.scopeKey) {
      this.clearAll();
      this.scopeKey = nextScope;
    }
  }

  getScopeKey(): string {
    return this.scopeKey;
  }

  getGeneration(): number {
    return this.generation;
  }

  /**
   * Retrieves a cached value for the current session scope, coalescing concurrent
   * identical GETs and rejecting stale responses if invalidated or logged out in-flight.
   */
  getOrFetch<T>(
    namespace: string,
    key: string,
    fetcher: () => Observable<T>,
    options?: { maxEntries?: number }
  ): Observable<T> {
    const fullKey = `${this.scopeKey}::${namespace}::${key}`;
    const currentGen = this.generation;

    const existing = this.cache.get(fullKey) as CacheEntry<T> | undefined;
    if (existing && existing.generation === currentGen) {
      // Refresh LRU position when bounded
      if (options?.maxEntries) {
        this.cache.delete(fullKey);
        this.cache.set(fullKey, existing);
      }
      return of(existing.value);
    }

    const active = this.inFlight.get(fullKey) as InFlightEntry<T> | undefined;
    if (active && active.valid && active.generation === currentGen) {
      return active.obs$;
    }

    const requestGen = currentGen;
    const entry: InFlightEntry<T> = {
      obs$: EMPTY,
      generation: requestGen,
      valid: true,
    };

    const obs$ = fetcher().pipe(
      switchMap((val) => {
        if (!entry.valid || this.generation !== requestGen) {
          return EMPTY;
        }
        return of(val);
      }),
      tap((val) => {
        if (entry.valid && this.generation === requestGen) {
          if (options?.maxEntries && options.maxEntries > 0) {
            this.evictOldestInNamespace(namespace, options.maxEntries - 1);
          }
          this.cache.set(fullKey, { value: val, generation: requestGen });
        }
      }),
      catchError((err) => {
        if (this.inFlight.get(fullKey) === entry) {
          this.inFlight.delete(fullKey);
        }
        return throwError(() => err);
      }),
      finalize(() => {
        if (this.inFlight.get(fullKey) === entry) {
          this.inFlight.delete(fullKey);
        }
      }),
      shareReplay(1)
    );

    entry.obs$ = obs$;
    this.inFlight.set(fullKey, entry);
    return obs$;
  }

  invalidatePrefix(namespacePrefix: string): void {
    const target = `${this.scopeKey}::${namespacePrefix}`;
    for (const k of Array.from(this.cache.keys())) {
      if (k.startsWith(target)) {
        this.cache.delete(k);
      }
    }
    for (const [k, entry] of Array.from(this.inFlight.entries())) {
      if (k.startsWith(target)) {
        entry.valid = false;
        this.inFlight.delete(k);
      }
    }
  }

  markDirty(flag: string): void {
    this.dirtyFlags.add(flag);
  }

  isDirty(flag: string): boolean {
    return this.dirtyFlags.has(flag);
  }

  consumeDirty(flag: string): boolean {
    if (this.dirtyFlags.has(flag)) {
      this.dirtyFlags.delete(flag);
      return true;
    }
    return false;
  }

  clearAll(): void {
    this.generation++;
    for (const entry of this.inFlight.values()) {
      entry.valid = false;
    }
    this.cache.clear();
    this.inFlight.clear();
    this.dirtyFlags.clear();
    this.scopeKey = 'anonymous';
  }

  private evictOldestInNamespace(namespace: string, maxKeep: number): void {
    const prefix = `${this.scopeKey}::${namespace}::`;
    const matchingKeys: string[] = [];
    for (const k of this.cache.keys()) {
      if (k.startsWith(prefix)) {
        matchingKeys.push(k);
      }
    }
    while (matchingKeys.length > maxKeep) {
      const oldest = matchingKeys.shift();
      if (oldest) {
        this.cache.delete(oldest);
      }
    }
  }
}
