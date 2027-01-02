'use strict';

const assert = require('node:assert/strict');
const { planPresetFolders } = require('../build/lib/presetFolders');

const chart = id => ({ _id: `echarts.0.${id}`, type: 'chart', common: { name: id }, native: {} });
const folder = (id, native = {}) => ({ _id: `echarts.0.${id}`, type: 'folder', common: { name: id }, native });

describe('the folders of the presets have objects (#1368)', () => {
    it('creates every missing folder above a preset, the upper ones first', () => {
        const presets = [chart('Power'), chart('_consumption_.hm-rpc_0.Day'), chart('Heating.Living'), chart('Heating.Bath')];
        assert.deepEqual(planPresetFolders(presets, [folder('Heating')], 'echarts.0'), {
            create: ['echarts.0._consumption_', 'echarts.0._consumption_.hm-rpc_0'],
            remove: [],
        });
    });

    it('a preset can be the parent of another one, and other instances do not matter', () => {
        const presets = [chart('A'), chart('A.B'), { ...chart('x'), _id: 'echarts.1.C.D' }];
        assert.deepEqual(planPresetFolders(presets, [], 'echarts.0'), { create: [], remove: [] });
    });

    it('removes only the empty folders that the adapter created', () => {
        const folders = [folder('Old', { presetFolder: true }), folder('Own'), folder('Heating', { presetFolder: true })];
        assert.deepEqual(planPresetFolders([chart('Heating.Living')], folders, 'echarts.0'), {
            create: [],
            remove: ['echarts.0.Old'],
        });
    });

    it('the adapter writes the folders', async () => {
        const path = require.resolve('@iobroker/adapter-core');
        const original = require.cache[path];
        const objects = Object.fromEntries(
            [chart('New.Living'), folder('Old', { presetFolder: true })].map(obj => [obj._id, obj]),
        );
        class Adapter {
            namespace = 'echarts.0';
            log = { debug() {}, warn: text => assert.fail(text) };
            on() {}
            getForeignObjectsAsync(_pattern, type) {
                return Promise.resolve(
                    Object.fromEntries(Object.entries(objects).filter(([, obj]) => obj.type === type)),
                );
            }
            setForeignObjectNotExistsAsync(id, obj) {
                objects[id] ||= { _id: id, ...obj };
                return Promise.resolve();
            }
            delForeignObjectAsync(id) {
                delete objects[id];
                return Promise.resolve();
            }
        }
        const main = require.resolve('../build/main');
        const loaded = require.cache[main];
        require.cache[path] = { id: path, filename: path, loaded: true, exports: { Adapter } };
        delete require.cache[main];
        try {
            await require('../build/main')({}).syncPresetFolders();
        } finally {
            delete require.cache[main];
            if (loaded) {
                require.cache[main] = loaded;
            }
            if (original) {
                require.cache[path] = original;
            } else {
                delete require.cache[path];
            }
        }
        assert.deepEqual(Object.keys(objects).sort(), ['echarts.0.New', 'echarts.0.New.Living']);
        assert.deepEqual(objects['echarts.0.New'], {
            _id: 'echarts.0.New',
            type: 'folder',
            common: { name: 'New' },
            native: { presetFolder: true },
        });
    });
});
