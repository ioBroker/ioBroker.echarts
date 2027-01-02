"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.planPresetFolders = planPresetFolders;
/**
 * Which folder objects of the presets are missing, and which ones are not needed anymore?
 *
 * The editor knows only presets and shows the parts of their IDs as folders. Without an object for every
 * folder, the presets in it have no parent in the object tree (#1368).
 *
 * @param presets objects of type chart
 * @param folders objects of type folder
 * @param namespace namespace of the instance, e.g. `echarts.0`
 * @returns IDs to create (the upper ones first) and to delete; only folders that were created here are deleted
 */
function planPresetFolders(presets, folders, namespace) {
    const depth = namespace.split('.').length;
    const needed = new Set();
    for (const { _id } of presets) {
        if (_id.startsWith(`${namespace}.`)) {
            const parts = _id.split('.');
            for (let i = depth + 1; i < parts.length; i++) {
                needed.add(parts.slice(0, i).join('.'));
            }
        }
    }
    const existing = new Set([...presets, ...folders].map(({ _id }) => _id));
    return {
        create: [...needed].filter(id => !existing.has(id)).sort(),
        remove: folders.filter(({ _id, native }) => native?.presetFolder && !needed.has(_id)).map(({ _id }) => _id),
    };
}
//# sourceMappingURL=presetFolders.js.map