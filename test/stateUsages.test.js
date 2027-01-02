'use strict';

// getStateUsages: where the presets use states (admin, common.supportedMessages.stateUsages)
const assert = require('node:assert/strict');
const { collectChartUsages, filterStateUsages, markStateId, patternToRegExp } = require('../build/lib/stateUsages');

const PRESETS = [
    {
        _id: 'echarts.0.Heating.Living.Temperatures',
        type: 'chart',
        common: { name: 'Temperatures' },
        native: {
            data: {
                l: [
                    { id: 'hm-rpc.0.ABC.1.TEMPERATURE', name: 'Living room', instance: 'system.adapter.history.0' },
                    { id: 'alias.0.Outside.Temperature', name: '' },
                    { id: '', name: 'Empty line' },
                    null,
                    // the same state twice with the same name: one place
                    { id: 'alias.0.Outside.Temperature', name: 'Outside' },
                    { id: 'alias.0.Outside.Temperature', name: 'Outside' },
                ],
                marks: [
                    { lineId: 0, upperValueOrId: '0_userdata.0.Setpoint', lowerValueOrId: '20.5', text: 'Setpoint' },
                    { lineId: 0, upperValueOrId: 25, lowerValueOrId: '0_userdata.0.Min' },
                    { lineId: 0, upperValueOrId: '', lowerValueOrId: '' },
                ],
                ticks: '0_userdata.0.Ticks',
            },
        },
    },
    {
        _id: 'echarts.0.Power',
        type: 'chart',
        common: { name: { en: 'Power', de: 'Leistung' } },
        native: {
            data: {
                // a preset of an older version: the lines in `lines`, the markings in `m`
                lines: [{ id: 'shelly.0.Power' }],
                m: [{ l: 0, v: 'shelly.0.Limit', vl: '', d: '' }],
            },
        },
    },
    // no name: the last part of the ID
    { _id: 'echarts.0.Unnamed', type: 'chart', common: {}, native: { data: { l: [{ id: 'a.0.b' }] } } },
    // not of this instance, not a chart, no data
    { _id: 'echarts.1.Other', type: 'chart', common: { name: 'Other' }, native: { data: { l: [{ id: 'x.0.y' }] } } },
    { _id: 'echarts.0.State', type: 'state', common: { name: 'State' }, native: { data: { l: [{ id: 'x.0.z' }] } } },
    { _id: 'echarts.0.NoData', type: 'chart', common: { name: 'No data' }, native: {} },
];

const FOLDERS = [{ _id: 'echarts.0.Heating', type: 'folder', common: { name: { en: 'Heating', de: 'Heizung' } } }];

describe('getStateUsages: the usages of the presets', () => {
    it('lists the lines, the markings with a state and the ticks, with folders, link and object', () => {
        const usages = collectChartUsages({ presets: PRESETS, folders: FOLDERS, namespace: 'echarts.0', lang: 'en' });
        const link = '#tab-echarts/echarts.0.Heating.Living.Temperatures';
        const objectId = 'echarts.0.Heating.Living.Temperatures';
        const where = ['Heating', 'Living', 'Chart "Temperatures"'];
        assert.deepEqual(usages.slice(0, 6), [
            {
                id: 'hm-rpc.0.ABC.1.TEMPERATURE',
                access: ['read'],
                where: [...where, 'Line "Living room"'],
                objectId,
                link,
            },
            { id: 'alias.0.Outside.Temperature', access: ['read'], where: [...where, 'Line 2'], objectId, link },
            {
                id: 'alias.0.Outside.Temperature',
                access: ['read'],
                where: [...where, 'Line "Outside"'],
                objectId,
                link,
            },
            {
                id: '0_userdata.0.Setpoint',
                access: ['read'],
                where: [...where, 'Marking "Setpoint"', 'Upper value'],
                objectId,
                link,
            },
            {
                id: '0_userdata.0.Min',
                access: ['read'],
                where: [...where, 'Marking 2', 'Lower value'],
                objectId,
                link,
            },
            { id: '0_userdata.0.Ticks', access: ['read'], where: [...where, 'X-axis ticks'], objectId, link },
        ]);
        assert.deepEqual(
            usages.slice(6).map(usage => [usage.id, usage.where.join(' / ')]),
            [
                ['shelly.0.Power', 'Chart "Power" / Line 1'],
                ['shelly.0.Limit', 'Chart "Power" / Marking 1 / Upper value'],
                ['a.0.b', 'Chart "Unnamed" / Line 1'],
            ],
        );
        assert.equal(usages.length, 9, 'no presets of other instances, no other objects, no preset without data');
    });

    it('translates the texts and the names of the folders and presets', () => {
        const usages = collectChartUsages({ presets: PRESETS, folders: FOLDERS, namespace: 'echarts.0', lang: 'de' });
        assert.deepEqual(usages[0].where, ['Heizung', 'Living', 'Diagramm "Temperatures"', 'Linie "Living room"']);
        assert.deepEqual(usages[3].where.slice(-2), ['Markierung "Setpoint"', 'Oberer Wert']);
        assert.deepEqual(usages[6].where, ['Diagramm "Leistung"', 'Linie 1']);
        // an unknown language: English
        const other = collectChartUsages({ presets: PRESETS, namespace: 'echarts.0', lang: 'xx' });
        assert.deepEqual(other[6].where, ['Chart "Power"', 'Line 1']);
    });

    it('takes only the presets of its own namespace', () => {
        const usages = collectChartUsages({ presets: PRESETS, namespace: 'echarts.1' });
        assert.deepEqual(usages, [
            {
                id: 'x.0.y',
                access: ['read'],
                where: ['Chart "Other"', 'Line 1'],
                objectId: 'echarts.1.Other',
                link: '#tab-echarts/echarts.1.Other',
            },
        ]);
    });

    it('tells a state ID of a marking from a value like ChartModel', () => {
        assert.equal(markStateId('hm-rpc.0.ABC.TEMPERATURE'), 'hm-rpc.0.ABC.TEMPERATURE');
        assert.equal(markStateId(' 0_userdata.0.Max '), '0_userdata.0.Max');
        assert.equal(markStateId('20.5'), null);
        assert.equal(markStateId('20'), null);
        assert.equal(markStateId('-1.50'), null);
        assert.equal(markStateId(20.5), null);
        assert.equal(markStateId(''), null);
        assert.equal(markStateId(undefined), null);
    });

    it('filters by IDs and patterns', () => {
        const usages = [
            { id: 'a.0.b', where: ['1'] },
            { id: 'a.0.c', where: ['2'] },
            { id: 'a.0.*', pattern: true, where: ['3'] },
            { id: '/^b\\.0\\.\\d+$/g', pattern: true, where: ['4'] },
            { id: '/[/', pattern: true, where: ['5'] },
        ];
        assert.equal(filterStateUsages(usages), usages);
        assert.equal(filterStateUsages(usages, []), usages);
        assert.deepEqual(
            filterStateUsages(usages, ['a.0.b']).map(usage => usage.where[0]),
            ['1', '3'],
        );
        assert.deepEqual(
            filterStateUsages(usages, ['b.0.12', 'b.0.13']).map(usage => usage.where[0]),
            ['4'],
        );
        assert.deepEqual(filterStateUsages(usages, ['x.0.y']), []);
        assert.equal(patternToRegExp('/[/'), null);
        assert.ok(patternToRegExp('a.*.b').test('a.0.x.b'));
        assert.ok(!patternToRegExp('a.*.b').test('aX0.b'));
    });
});

describe('getStateUsages: the message', () => {
    let adapter;
    let reads;
    let presets;

    beforeEach(() => {
        const corePath = require.resolve('@iobroker/adapter-core');
        const saved = require.cache[corePath];
        class Adapter {
            constructor() {
                this.namespace = 'echarts.0';
                this.log = { debug() {}, info() {}, warn() {}, error() {} };
                this.handlers = {};
            }
            on(event, handler) {
                this.handlers[event] = handler;
            }
            setTimeout() {}
            clearTimeout() {}
        }
        require.cache[corePath] = { id: corePath, filename: corePath, loaded: true, exports: { Adapter } };
        try {
            delete require.cache[require.resolve('../build/main')];
            adapter = require('../build/main')({});
        } finally {
            if (saved) {
                require.cache[corePath] = saved;
            } else {
                delete require.cache[corePath];
            }
        }
        reads = 0;
        presets = { [PRESETS[1]._id]: PRESETS[1] };
        adapter.getForeignObjectsAsync = async (pattern, type) => {
            assert.equal(pattern, 'echarts.0.*');
            if (type === 'chart') {
                reads++;
                return JSON.parse(JSON.stringify(presets));
            }
            return {};
        };
        adapter.subscribeObjectsAsync = async () => {};
    });

    const ask = message =>
        new Promise(resolve => {
            adapter.sendTo = (to, command, answer, callback) => {
                assert.equal(to, 'system.adapter.admin.0');
                assert.equal(command, 'getStateUsages');
                assert.ok(callback);
                resolve(answer);
            };
            adapter.handlers.message({
                command: 'getStateUsages',
                message,
                from: 'system.adapter.admin.0',
                callback: {},
            });
        });

    it('answers all usages, or only those of the IDs, in the language', async () => {
        const all = await ask({ lang: 'de' });
        assert.equal(all.version, 1);
        assert.deepEqual(
            all.usages.map(usage => [usage.id, usage.where.join(' / ')]),
            [
                ['shelly.0.Power', 'Diagramm "Leistung" / Linie 1'],
                ['shelly.0.Limit', 'Diagramm "Leistung" / Markierung 1 / Oberer Wert'],
            ],
        );
        const some = await ask({ ids: ['shelly.0.Limit', 'other.0.x'] });
        assert.deepEqual(
            some.usages.map(usage => usage.id),
            ['shelly.0.Limit'],
        );
        assert.equal(some.usages[0].where[0], 'Chart "Power"');
        // without a message: all, in English
        assert.equal((await ask(undefined)).usages.length, 2);
    });

    it('keeps the presets until an object of the instance changes', async () => {
        await adapter.main().catch(() => {}); // only the subscription matters here
        reads = 0;
        await ask({});
        await ask({ lang: 'de' });
        await ask({ ids: ['shelly.0.Power'] });
        assert.equal(reads, 1, 'read once');

        adapter.handlers.objectChange('system.adapter.admin.0', null);
        await ask({});
        assert.equal(reads, 1, 'objects of others do not matter');

        presets[PRESETS[2]._id] = PRESETS[2];
        adapter.handlers.objectChange(PRESETS[2]._id, PRESETS[2]);
        const answer = await ask({});
        assert.equal(reads, 2, 'read again after a change');
        assert.deepEqual(
            answer.usages.map(usage => usage.id),
            ['shelly.0.Power', 'shelly.0.Limit', 'a.0.b'],
        );
    });

    it('answers an error if the presets cannot be read', async () => {
        adapter.getForeignObjectsAsync = async () => {
            throw new Error('no connection');
        };
        assert.deepEqual(await ask({}), {
            version: 1,
            usages: [],
            error: 'Cannot read the presets: Error: no connection',
        });
    });
});
