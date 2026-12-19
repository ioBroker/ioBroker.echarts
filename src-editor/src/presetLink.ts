/**
 * A link to a preset, e.g. from the tab "Usage" of an object in admin: `#tab-echarts/<preset id>` in the address of
 * admin, which shows the editor in its iframe. Without admin around it the editor takes `#preset=<preset id>`.
 */

/** The admin tab of the charts: `tab-echarts` (`common.adminTab.singleton`), `tab-echarts-<instance>` without it */
const TAB = /^tab-echarts(-\d+)?$/;

/** admin around the editor, null if the editor runs on its own or admin is of another origin */
function adminWindow(): Window | null {
    try {
        // reading the address of the parent throws if it is of another origin
        if (window.parent && window.parent !== window && window.parent.location.hash !== undefined) {
            return window.parent;
        }
    } catch {
        // another origin
    }
    return null;
}

/**
 * The parts of the address of admin after `#`, decoded
 *
 * @param win the window of admin
 */
function hashParts(win: Window): string[] {
    return win.location.hash
        .replace(/^#/, '')
        .split('/')
        .map(part => {
            try {
                return decodeURIComponent(part);
            } catch {
                return part;
            }
        });
}

/** Reads the ID of the linked preset from the address of admin, null if there is none */
export function readPresetLink(): string | null {
    const win = adminWindow();
    if (!win) {
        return null;
    }
    const parts = hashParts(win);
    const id = TAB.test(parts[0]) ? parts[1] : '';
    return id?.startsWith('echarts.') ? id : null;
}

/** Removes the link from the address of admin, so a reload does not open the preset again */
export function clearPresetLink(): void {
    const win = adminWindow();
    if (!win) {
        return;
    }
    try {
        // replaceState fires no "hashchange": admin stays where it is
        win.history.replaceState(
            win.history.state,
            '',
            `${win.location.pathname}${win.location.search}#${hashParts(win)[0]}`,
        );
    } catch {
        // not allowed: the link stays
    }
}

/**
 * Calls the handler when the address of admin gets a new link (admin keeps its tab, the user follows another link)
 *
 * @param handler called with the ID of the linked preset
 * @returns the function that stops listening
 */
export function onPresetLink(handler: (presetId: string) => void): () => void {
    const win = adminWindow();
    if (!win) {
        return () => {};
    }
    const listener = (): void => {
        const presetId = readPresetLink();
        if (presetId) {
            handler(presetId);
        }
    };
    win.addEventListener('hashchange', listener);
    return () => win.removeEventListener('hashchange', listener);
}
