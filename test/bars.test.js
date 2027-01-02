'use strict';

const assert = require('node:assert/strict');
const moment = require('moment');
const { default: ChartModel } = require('../build/lib/ChartModel');
const { default: ChartOption } = require('../build/lib/ChartOption');

const HOUR = 3_600_000;
const NOW = Math.floor(Date.now() / HOUR) * HOUR;

/** Reads a preset with the source `json` and answers the data and the option for echarts */
function draw(lines, config) {
    const values = [-2, -1, 0, 1, 2].map(hour => ({ ts: NOW + hour * HOUR + 1, val: hour + 10 }));
    const model = new ChartModel(
        {
            getState: () => Promise.resolve({ val: JSON.stringify(values) }),
            getObject: id =>
                Promise.resolve({ _id: id, type: 'state', common: { name: id, type: 'string' }, native: {} }),
            getSystemConfig: () => Promise.resolve({ common: { language: 'en', defaultHistory: 'history.0' } }),
        },
        {
            aggregateBar: 60,
            l: lines.map(line => ({ id: 'test.0.json', instance: 'json', chartType: 'bar', aggregate: 'max', ...line })),
            ...config,
        },
        { serverSide: true },
    );
    return new Promise((resolve, reject) => {
        model.onError(reject);
        model.onUpdate((series, actual, categories) => {
            const option = new ChartOption(moment, 'light', text => String(text).length * 8);
            resolve({ series, categories, option: option.getOption(series, model.getConfig(), actual, categories) });
        });
    });
}

describe('bars', () => {
    it('the Y-axis has the color of the bars with "left colored" and "right colored" (#1367)', async () => {
        const { option } = await draw([
            { color: '#123456', yaxe: 'leftColor' },
            { color: '#abcdef', yaxe: 'rightColor' },
            { color: '#ff0000', yaxe: 'left' },
        ]);
        assert.deepEqual(
            option.yAxis.map(axis => axis.axisLabel.color),
            ['#123456', '#abcdef', undefined],
        );
    });

    it('a marking without a color takes the one of the bars', async () => {
        const mark = { lineId: 0, lowerValueOrId: '5', upperValueOrId: '', text: 'Limit' };
        const own = { ...mark, lowerValueOrId: '6', color: '#00ff00' };
        const { option } = await draw([{ color: '#123456' }], { marks: [mark, own] });
        assert.deepEqual(
            option.series[0].markLine.data.map(line => line.lineStyle.color),
            ['#123456', '#00ff00'],
        );
    });

    it('the sum stands above the positive bars, or below the stack if all bars are negative (#1272)', async () => {
        const echarts = require('echarts');
        const sumAt = async (...formulas) => {
            const { option } = await draw(
                formulas.map((convert, i) => ({ convert, commonYAxis: i ? '0' : '' })),
                { barSum: true, barLabels: 'inside' },
            );
            const chart = echarts.init(null, null, { renderer: 'svg', ssr: true, width: 800, height: 400 });
            chart.setOption(option);
            const model = chart.getModel().getSeriesByIndex(formulas.length).getData();
            const index = option.series[formulas.length].data.findIndex(value => value !== null);
            const result = {
                end: Math.round(model.get(model.getCalculationInfo('stackResultDimension'), index)),
                position: model.getItemModel(index).get(['label', 'position']),
            };
            chart.dispose();
            return result;
        };
        // the first bar has the value 8
        assert.deepEqual(await sumAt('val', 'val'), { end: 16, position: 'top' });
        assert.deepEqual(await sumAt('val', '-val'), { end: 8, position: 'top' });
        assert.deepEqual(await sumAt('-val', 'val'), { end: 8, position: 'top' });
        assert.deepEqual(await sumAt('-val', '-val'), { end: -16, position: 'bottom' });
    });

    it('"no values in future" keeps the bar of now and drops the later ones (#1063)', async () => {
        const all = await draw([{}]);
        const bars = ({ series, categories }) =>
            categories.map((ts, i) => [(ts - NOW) / HOUR, series[0][i]]).filter(([, val]) => val);
        assert.deepEqual(
            bars(all).map(([, val]) => val),
            [8, 9, 10, 11, 12],
        );
        assert.deepEqual(
            bars(await draw([{ noFuture: true }])).map(([, val]) => val),
            [8, 9, 10],
        );
    });
});
