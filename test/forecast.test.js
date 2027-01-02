'use strict';

// Sources of the type `json`: a forecast in the common format (role json.forecast) and the plain arrays
const assert = require('node:assert/strict');
const { default: ChartModel } = require('../build/lib/ChartModel');

const HOUR = 3_600_000;
const NOW = Math.floor(Date.now() / HOUR) * HOUR;

/** Reads one line and answers what the chart draws */
function read(val, line, config) {
    let state = { val: typeof val === 'string' ? val : JSON.stringify(val) };
    const socket = {
        getState: () => Promise.resolve(state),
        getObject: id =>
            Promise.resolve({ _id: id, type: 'state', common: { name: 'Test', type: 'string' }, native: {} }),
        getSystemConfig: () => Promise.resolve({ common: { language: 'en', defaultHistory: 'history.0' } }),
    };
    const model = new ChartModel(
        socket,
        { l: [{ id: 'test.0.forecast', instance: 'json', chartType: 'line', ...line }], legActual: true, ...config },
        { serverSide: true },
    );
    return new Promise((resolve, reject) => {
        model.onError(reject);
        model.onUpdate((series, actual, categories) =>
            resolve({ model, actual, categories, line: model.getConfig().l[0], series: series[0] }),
        );
    });
}

const forecast = points => ({ version: 1, issuedAt: NOW, expiresAt: NOW + HOUR, unit: 'W', points });
const points = [
    { start: NOW - HOUR, end: NOW + HOUR, value: 10 },
    { start: NOW + HOUR, end: NOW + 3 * HOUR, value: 20 },
    // one hour is missing
    { start: NOW + 4 * HOUR, end: NOW + 6 * HOUR, value: 30 },
];
const drawn = series => series.map(({ value: [ts, val] }) => [(ts - NOW) / HOUR, val]);

describe('forecast as source', () => {
    it('a line has the value in the middle of its interval, and a gap stays a gap', async () => {
        const { series, line, actual } = await read(forecast(points));
        assert.deepEqual(drawn(series), [
            [0, 10],
            [2, 20],
            [3, null],
            [5, 30],
        ]);
        assert.equal(line.unit, 'W');
        assert.equal(actual[0], 10, 'the value of now and not the last one');
    });

    it('steps reach from the start to the end of the interval', async () => {
        const { series } = await read(forecast(points), { chartType: 'steps' });
        const at = drawn(series).map(([hour, val]) => [Math.round(hour * 1000) / 1000, val]);
        assert.deepEqual(at, [
            [-1, 10],
            [1, 10],
            [1, 20],
            [3, 20],
            [3, null],
            [4, 30],
            [6, 30],
        ]);
    });

    it('a bar belongs to the start of the interval', async () => {
        const { series, categories } = await read(
            forecast(points),
            { chartType: 'bar', aggregate: 'max' },
            { aggregateBar: 60 },
        );
        const bars = categories.map((ts, i) => [(ts - NOW) / HOUR, series[i]]).filter(([, val]) => val);
        assert.deepEqual(bars, [
            [-1, 10],
            [1, 20],
            [4, 30],
        ]);
    });

    it('a unit of the user wins', async () => {
        const { line } = await read(forecast(points), { unit: 'Watt' });
        assert.equal(line.unit, 'Watt');
    });

    it('a newer format is not drawn', async () => {
        const { series } = await read({ ...forecast(points), version: 2 });
        assert.deepEqual(
            series.filter(({ value }) => value[1] !== null),
            [],
        );
    });
});

describe('JSON as source', () => {
    const expected = [
        [-2, 1],
        [-1, 2],
    ];
    const ts = [NOW - HOUR, NOW - 2 * HOUR];

    for (const [name, json] of Object.entries({
        'ts and val': [
            { ts: ts[0], val: 2 },
            { ts: ts[1], val: 1 },
        ],
        't and y': [
            { t: ts[0], y: 2 },
            { t: ts[1], y: 1 },
        ],
        'time as text and value': [
            { time: new Date(ts[0]).toISOString(), value: 2 },
            { time: new Date(ts[1]).toISOString(), value: 1 },
        ],
        'seconds in history': { history: ts.map((t, i) => ({ ts: t / 1000, val: 2 - i })) },
    })) {
        it(`${name}: read and updated`, async () => {
            const { model, series, actual } = await read(json);
            assert.deepEqual(drawn(series), expected);
            assert.equal(actual[0], 2, 'the last value');

            // an update of the state knows the same names
            const update = new Promise(resolve => model.onUpdate(data => resolve(data[0])));
            model.onStateChange('test.0.forecast', { val: JSON.stringify(json) });
            assert.deepEqual(drawn(await update), expected);
        });
    }
});
