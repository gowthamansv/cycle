import { Injectable } from '@angular/core';
import { Observable, catchError, finalize, of, shareReplay, tap, throwError } from 'rxjs';

interface CacheEntry<T> {
  value: T;
  generation: number;
}

interface InFlightEntry<T> {
  obs$: Observable<T>;
  generation: number;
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
   * Updates the active identity/role/facility scope.
   * Clears all cached entries synchronously if the scope changes.
   */
  setScope(userId?: string | null, role?: string | null, facility?: string | null): void {
    const nextScope = `${userId || 'anon'}:${(role || 'none').toLowerCase()}:${facility || 'default'}`;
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
    if (active && active.generation === currentGen) {
      return active.obs$;
    }

    const requestGen = currentGen;
    const obs$ = fetcher().pipe(
      tap((val) => {
        if (this.generation === requestGen) {
          if (options?.maxEntries && options.maxEntries > 0) {
            this.evictOldestInNamespace(namespace, options.maxEntries - 1);
          }
          this.cache.set(fullKey, { value: val, generation: requestGen });
        }
      }),
      catchError((err) => {
        if (this.inFlight.get(fullKey)?.generation === requestGen) {
          this.inFlight.delete(fullKey);
        }
        return throwError(() => err);
      }),
      finalize(() => {
        if (this.inFlight.get(fullKey)?.generation === requestGen) {
          this.inFlight.delete(fullKey);
        }
      }),
      shareReplay(1)
    );

    this.inFlight.set(fullKey, { obs$, generation: requestGen });
    return obs$;
  }

  invalidatePrefix(namespacePrefix: string): void {
    const target = `${this.scopeKey}::${namespacePrefix}`;
    for (const k of Array.from(this.cache.keys())) {
      if (k.startsWith(target)) {
        this.cache.delete(k);
      }
    }
    for (const k of Array.from(this.inFlight.keys())) {
      if (k.startsWith(target)) {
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
