/**
 * Settles startup once; late work cannot cover a failed shelf.
 * @param {{onFailure: () => void, timeout?: number,
 * schedule?: (fn: () => void, ms: number) => ReturnType<typeof setTimeout>,
 * cancel?: (handle: ReturnType<typeof setTimeout>) => void}} options
 */
export function createStartup({ onFailure, timeout = 8000, schedule = setTimeout, cancel = clearTimeout }: {
    onFailure: () => void;
    timeout?: number;
    schedule?: (fn: () => void, ms: number) => ReturnType<typeof setTimeout>;
    cancel?: (handle: ReturnType<typeof setTimeout>) => void;
}) {
    let state = 'pending';
    const timer = schedule(fail, timeout);
    function fail() {
        if (state !== 'pending')
            return false;
        state = 'failed';
        cancel(timer);
        onFailure();
        return true;
    }
    return {
        get pending() { return state === 'pending'; },
        ready() {
            if (state !== 'pending')
                return false;
            state = 'ready';
            cancel(timer);
            return true;
        },
        fail,
    };
}
