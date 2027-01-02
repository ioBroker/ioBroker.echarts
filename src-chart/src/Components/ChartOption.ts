// Default import (not `* as moment`): with esModuleInterop the namespace object is not callable,
// and `MomentType` below has to stay callable — ChartView passes its own default import in.
import type moment from 'moment';
import type { ChartConfigMore, ChartLineConfigMore, ChartThemeColor, ThemeChartType } from '../../../src/types';
import type { BarAndLineSeries, BarSeries, EchartsOneValue, LineSeries } from './ChartModel';
// `resolution-mode: import` on the echarts type imports: tasksChart.js copies this file into
// src/lib/ for the CommonJS backend, which resolves modules as Node16. Without the attribute
// echarts resolves to its .d.cts bundle there — a second, unrelated set of declarations — while
// this app (Bundler resolution) uses the .d.ts one. Pinning both to the ESM bundle keeps a single
// type identity in both builds.
import type { EChartsOption, LegendComponentOption, TooltipComponentOption } from 'echarts/types/dist/echarts' with {
    'resolution-mode': 'import',
};
import type {
    CallbackDataParams,
    GridOption,
    LinearGradientObject,
    PiecewiseVisualMapOption,
    RegisteredSeriesOption,
    TitleOption,
    XAXisOption,
    YAXisOption,
} from 'echarts/types/dist/shared' with { 'resolution-mode': 'import' };

type ThemeType = 'light' | 'dark';

/** The colors that can have an own value for the dark theme */
const THEME_COLORS: ChartThemeColor[] = [
    'window_bg',
    'bg_custom',
    'border_color',
    'titleColor',
    'x_labels_color',
    'x_ticks_color',
    'y_labels_color',
    'y_ticks_color',
    'grid_color',
    'legColor',
    'legBg',
    'barFontColor',
    'exportColor',
    'exportDataColor',
];

// The time formats offered in the editor use `<br />` (with spaces) as a line break, custom ones may use `<br/>`
/** The needle of the gauge, as the echarts example draws it */
/**
 * The next round number above (or below) a value, so an automatic gauge scale ends somewhere a
 * human would have picked: 160.9 -> 200, -3.2 -> -4, 0.42 -> 0.5.
 */
/** A number out of a setting that may be a string, an empty string or nothing at all. */
function toNumber(value: number | string | undefined | null): number | undefined {
    if (value === undefined || value === null || value === '') {
        return undefined;
    }
    const num = typeof value === 'number' ? value : parseFloat(value);
    return isFinite(num) ? num : undefined;
}

const NICE_STEPS = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];

function niceScale(value: number): number {
    if (!value) {
        return 0;
    }
    // a little air above the value, so the pointer does not stand at the very end of the scale
    const target = Math.abs(value) * 1.05;
    const magnitude = Math.pow(10, Math.floor(Math.log10(target)));
    const step = NICE_STEPS.find(one => one * magnitude >= target) || 10;
    return (value < 0 ? -1 : 1) * step * magnitude;
}

/**
 * Takes the noise of floating point off a number: `15.4 + 0.05` is `15.450000000000001`, and
 * `14.85 * 100` is `1484.9999999999998`, which `Math.floor` would turn into 1484.
 */
function withoutNoise(value: number): number {
    // 15 digits: the noise sits in the 17th, and a counter like 1234567890123.45 keeps all of its own
    return parseFloat(value.toPrecision(15));
}

/** The border of an axis, rounded outwards to steps of `1 / factor` (factor is a power of ten) */
function roundBorder(value: number, factor: number, up: boolean): number {
    const scaled = withoutNoise(value * factor);
    return (up ? Math.ceil(scaled) : Math.floor(scaled)) / factor;
}

const GAUGE_POINTER =
    'path://M2.9,0.7L2.9,0.7c1.4,0,2.6,1.2,2.6,2.6v115c0,1.4-1.2,2.6-2.6,2.6l0,0c-1.4,0-2.6-1.2-2.6-2.6V3.3C0.3,1.9,1.4,0.7,2.9,0.7z';

const BR_TAG = /\s*<\s*br\s*\/?\s*>\s*/gi;

const THEMES: Record<ThemeChartType, string[]> = {
    azul: ['#f2385a', '#f5a503', '#4ad9d9', '#f7879c', '#c1d7a8', '#4dffd2', '#fccfd7', '#d5f6f6'],
    'bee-inspired': ['#001727', '#805500', '#ffff00', '#ffd11a', '#f2d71f', '#f2be19', '#f3a81a', '#fff5cc'],
    blue: ['#1790cf', '#1bb2d8', '#99d2dd', '#88b0bb', '#1c7099', '#038cc4', '#75abd0', '#afd6dd'],
    infographic: [
        '#C1232B',
        '#27727B',
        '#FCCE10',
        '#E87C25',
        '#B5C334',
        '#FE8463',
        '#9BCA63',
        '#FAD860',
        '#F3A43B',
        '#60C0DD',
        '#D7504B',
        '#C6E579',
        '#F4E001',
        '#F0805A',
        '#26C0C0',
    ],
    vintage: [
        '#d87c7c',
        '#919e8b',
        '#d7ab82',
        '#6e7074',
        '#61a0a8',
        '#efa18d',
        '#787464',
        '#cc7e63',
        '#724e58',
        '#4b565b',
    ],
    dark: [
        '#dd6b66',
        '#759aa0',
        '#e69d87',
        '#8dc1a9',
        '#ea7e53',
        '#eedd78',
        '#73a373',
        '#73b9bc',
        '#7289ab',
        '#91ca8c',
        '#f49f42',
    ],
    macarons: [
        '#2ec7c9',
        '#b6a2de',
        '#5ab1ef',
        '#ffb980',
        '#d87a80',
        '#8d98b3',
        '#e5cf0d',
        '#97b552',
        '#95706d',
        '#dc69aa',
        '#07a2a4',
        '#9a7fd1',
        '#588dd5',
        '#f5994e',
        '#c05050',
        '#59678c',
        '#c9ab00',
        '#7eb00a',
        '#6f5553',
        '#c14089',
    ],
    shine: ['#c12e34', '#e6b600', '#0098d9', '#2b821d', '#005eaa', '#339ca8', '#cda819', '#32a487'],
    roma: [
        '#E01F54',
        '#001852',
        '#f5e8c8',
        '#b8d2c7',
        '#c6b38e',
        '#a4d8c2',
        '#f3d999',
        '#d3758f',
        '#dcc392',
        '#2e4783',
        '#82b6e9',
        '#ff6347',
        '#a092f1',
        '#0a915d',
        '#eaf889',
        '#6699FF',
        '#ff6666',
        '#3cb371',
        '#d5b158',
        '#38b6b6',
    ],
    royal: ['#3f7ea6', '#993366', '#408000', '#8c6f56', '#a65149', '#731f17', '#adc2eb', '#d9c3b0'],
    'dark-blue': ['#00305a', '#004b8d', '#0074d9', '#4192d9', '#7abaf2', '#99cce6', '#d6ebf5', '#eeeeee'],
    'tech-blue': [
        '#4d4d4d',
        '#3a5897',
        '#007bb6',
        '#7094db',
        '#0080ff',
        '#b3b3ff',
        '#00bdec',
        '#33ccff',
        '#ccddff',
        '#eeeeee',
    ],
    red: ['#d8361b', '#f16b4c', '#f7b4a9', '#d26666', '#99311c', '#c42703', '#d07e75'],
    'red-velvet': ['#8b1a2d', '#a7314b', '#e6004c', '#ff8066', '#8e5c4e', '#ff1a66', '#d6c582', '#f0d4af'],
    green: ['#408829', '#68a54a', '#a9cba2', '#86b379', '#397b29', '#8abb6f', '#759c6a', '#bfd3b7'],
    light: [
        '#37A2DA',
        '#32C5E9',
        '#67E0E3',
        '#9FE6B8',
        '#FFDB5C',
        '#ff9f7f',
        '#fb7293',
        '#E062AE',
        '#E690D1',
        '#e7bcf3',
        '#9d96f5',
        '#8378EA',
        '#96BFFF',
    ],
    gray: ['#757575', '#c7c7c7', '#dadada', '#8b8b8b', '#b5b5b5', '#e9e9e9'],
    'dark-bold': ['#458c6b', '#f2da87', '#d9a86c', '#d94436', '#a62424', '#76bc9b', '#cce6da', '#eeeeee'],
};

type MomentType = typeof moment;

function padding2(num: number): string {
    if (!num) {
        return '00';
    }
    // on safari 9.0 it is unknown
    // return num.toString().padStart(2, '0');
    const numStr = (num || '').toString();
    if (numStr.length < 2) {
        return `0${numStr}`;
    }

    return numStr;
}

function rgba2hex(color: string): string {
    const rgb = color.replace(/\s/g, '').match(/^rgba?\((\d+),(\d+),(\d+),?([^,\s)]+)?/i);
    return rgb
        ? `#${parseInt(rgb[1], 10).toString(16).padStart(2, '0')}${parseInt(rgb[2], 10).toString(16).padStart(2, '0')}${parseInt(rgb[3], 10).toString(16).padStart(2, '0')}`
        : color;
}

function brighterColor(color: string, amt: number): string {
    let usePound = false;

    if (color.includes('rgb')) {
        color = rgba2hex(color);
    }

    if (color[0] === '#') {
        color = color.slice(1);
        usePound = true;
    }

    const num = parseInt(color, 16);

    let r = (num >> 16) + amt;
    if (r > 255) {
        r = 255;
    } else if (r < 0) {
        r = 0;
    }

    let b = ((num >> 8) & 0x00ff) + amt;
    if (b > 255) {
        b = 255;
    } else if (b < 0) {
        b = 0;
    }

    let g = (num & 0x0000ff) + amt;
    if (g > 255) {
        g = 255;
    } else if (g < 0) {
        g = 0;
    }

    return (usePound ? '#' : '') + (g | (b << 8) | (r << 16)).toString(16);
}

function getGradient(color: string): LinearGradientObject {
    return {
        type: 'linear',
        x: 0,
        y: 0,
        x2: 0,
        y2: 1,
        colorStops: [
            {
                offset: 0,
                color: brighterColor(color, 30),
            },
            {
                offset: 1,
                color,
            },
        ],
    };
}

/** One line of the tooltip. `null` if the series has nothing to show at this point */
type TooltipRow = {
    /** Name of the series. Lines sharing a name are merged into one row */
    name: string;
    seriesIndex: number;
    /** `false` if the value at this point is null, so a line with a real value can win the merge */
    hasValue: boolean;
    /** The value of a line at this point. Bars have none, they stand for a whole interval */
    lineValue?: number | null;
    html: string;
} | null;

/** What the tooltip has to know about the drawn chart. The option alone knows neither the mouse nor the pixels */
export interface ChartHoverHelper {
    /** Pixels from the top of the chart to the mouse or finger, `null` if it was not over the chart yet */
    getPointerY(): number | null;
    /** The pixel from the top of the chart at which this value stands on this Y-axis */
    valueToPixel(yAxisIndex: number, value: number): number;
    /** `false` if the line was switched off in the legend */
    isSeriesVisible(seriesIndex: number): boolean;
}

/** Lines closer together than this many pixels cannot be told apart with the mouse, so all of them are shown */
const NEAREST_LINE_TOLERANCE = 1;

/** The place the arrows that step the time range take beside the grid, see `ChartView.renderStepButtons` */
export const STEP_BUTTON_WIDTH = 20;

type ChartInfo = {
    xMin?: number;
    xMax?: number;
    yAxis: YAXisOption[];
    withSeconds?: boolean;
    withTime?: boolean;
    diff?: number;

    lastX?: number;
    lastY?: number;
    yMoved?: boolean;
    xMoved?: boolean;
    _yAxis?: YAXisOption[];

    padTop?: number;
    padBottom?: number;
    padLeft?: number;
    padRight?: number;

    /**
     * Distance from the border of the canvas for a title or a legend that stands outside the chart.
     * Filled by `reserveOutsideBands`, which also takes the place they need away from the grid.
     */
    outsideTitleTop?: number;
    outsideTitleBottom?: number;
    outsideLegendTop?: number;
    outsideLegendBottom?: number;

    /** The color every series is really drawn with, by series index. Filled by `getSeries` */
    seriesColors?: string[];

    lastWidth?: number;
};

/** Prefix of the id and the name of the series that only carries the sum of a stack */
const SUM_SERIES_ID = 'barSum';
/** Height of the invisible segment that carries the sum: only its sign matters, it must not be seen */
const SUM_SEGMENT = 1e-9;

class ChartOption {
    private readonly moment: MomentType;
    calcTextWidth: (text: string, fontSize: number) => number;
    private config: ChartConfigMore;
    private readonly themeType: ThemeType;
    private readonly chart: ChartInfo;
    private readonly isTouch: boolean =
        typeof window !== 'undefined' ? 'ontouchstart' in window.document.documentElement : false;
    private readonly compact: boolean;
    private lastFormattedTime: string | number | Date | null;
    private option: EChartsOption | null;
    private hoverHelper: ChartHoverHelper | null = null;
    private debug = false;

    constructor(
        moment: MomentType,
        themeType: ThemeType,
        calcTextWidth: (text: string, fontSize: number) => number,
        config?: ChartConfigMore,
        compact?: boolean,
    ) {
        this.moment = moment;
        if (!this.moment) {
            throw new Error('moment must be set and initialized');
        }

        this.config = config ? JSON.parse(JSON.stringify(config)) : null;
        this.calcTextWidth = calcTextWidth;
        this.themeType = themeType || 'light';
        this.chart = { yAxis: [] };
        this.compact = compact;
        this.lastFormattedTime = null;
    }

    /** Without it the tooltip shows all lines, e.g. when rendering on the server */
    setHoverHelper(hoverHelper: ChartHoverHelper): void {
        this.hoverHelper = hoverHelper;
    }

    /*
    setThemeName(themeType) {
        this.themeType = themeType || 'light';
    }

    setConfig(config) {
        this.config = config;
    }
    */

    /**
     * The preset as it is drawn in the given theme: in the dark theme every color with a value in
     * `<name>_dark` uses that one. The preset itself is not changed.
     */
    static applyThemeColors(config: ChartConfigMore, themeType: ThemeType): ChartConfigMore {
        if (!config || themeType !== 'dark') {
            return config;
        }
        let result = config;
        for (const name of THEME_COLORS) {
            const dark = config[`${name}_dark`];
            if (dark) {
                if (result === config) {
                    result = { ...config };
                }
                result[name] = dark;
            }
        }
        return result;
    }

    getHelperChartData(): ChartInfo {
        return this.chart;
    }

    convertData(data: LineSeries[], chartIndex: number, yAxisIndex: number): LineSeries {
        const values = data[chartIndex];
        if (!values?.length) {
            return [];
        }

        const yAxis: YAXisOption = this.chart.yAxis[yAxisIndex] || { max: null, min: null };
        this.chart.yAxis[yAxisIndex] = yAxis;

        for (let ii = 0; ii < values.length; ii++) {
            // Only a real number may widen the axis. An infinity or a NaN would spread it over
            // everything and ECharts would draw no label and no grid line at all.
            if (typeof values[ii].value[1] !== 'number' || !Number.isFinite(values[ii].value[1])) {
                continue;
            }

            if (yAxis.min === null || (yAxis.min as number) > values[ii].value[1]) {
                yAxis.min = values[ii].value[1];
            }
            if (yAxis.max === null || (yAxis.max as number) < values[ii].value[1]) {
                yAxis.max = values[ii].value[1];
            }
        }

        if (this.chart.xMin === null || this.chart.xMin > values[0].value[0]) {
            this.chart.xMin = values[0].value[0];
        }
        if (this.chart.xMax === null || this.chart.xMax < values[values.length - 1].value[0]) {
            this.chart.xMax = values[values.length - 1].value[0];
        }

        return values;
    }

    static getCommonAxis(commonYAxis: number, chartIndex: number): number {
        return (commonYAxis as unknown as string) === '' || commonYAxis === undefined
            ? chartIndex
            : parseInt(commonYAxis as unknown as string, 10) || 0;
    }

    getSeries(
        data: BarAndLineSeries[],
        theme: ThemeChartType,
    ): (
        | RegisteredSeriesOption['radar']
        | RegisteredSeriesOption['line']
        | RegisteredSeriesOption['scatter']
        | RegisteredSeriesOption['bar']
    )[] {
        this.chart.xMin = null;
        this.chart.xMax = null;
        // The value range is collected by `convertData` from the data of this call. It must not keep
        // the range of the call before, otherwise the Y-axis of a chart that is updated can only grow:
        // a `json` source that switches to a smaller set of values would keep the old, much too high
        // scale.
        this.chart.yAxis = [];
        this.chart.seriesColors = [];
        let colorCount = 0;

        const anyNotOwnAxis = this.config.l.find(
            (oneLine, i) => ChartOption.getCommonAxis(oneLine.commonYAxis, i) !== i,
        );
        const stacked = !!anyNotOwnAxis && this.isBarsStacked();
        // Beside bars the lines have an own time axis, see `getTimeAxisOfLines`
        const lineXAxisIndex = this.hasBarsAndLines() ? 1 : 0;

        const series = this.config.l.map((oneLine, i) => {
            const color = oneLine.color || (THEMES[theme] ? THEMES[theme][colorCount % THEMES[theme].length] : '');
            if (!oneLine.color) {
                colorCount++;
            }
            // `getVisualMap` needs the color that was really used, not only the configured one
            this.chart.seriesColors[i] = color;

            oneLine.shadowsize = parseFloat(oneLine.shadowsize as unknown as string) || 0;
            // A preset can carry the thickness as a string, e.g. "3" of the default preset. ECharts adds the line
            // width to the height of the clip rectangle, and with a string it concatenated "284" + "3" to "2843",
            // so the line was not clipped at the bottom of the grid any more (#1284)
            const thickness = parseFloat(oneLine.thickness as unknown as string);
            oneLine.thickness = Number.isFinite(thickness) ? thickness : 1;
            if ((oneLine.dashes as unknown as string) === 'false') {
                oneLine.dashes = false;
            } else if ((oneLine.dashes as unknown as string) === 'true') {
                oneLine.dashes = true;
            }

            const yAxisIndex = ChartOption.getCommonAxis(oneLine.commonYAxis, i);
            if (oneLine.chartType === 'bar') {
                const cfg: RegisteredSeriesOption['bar'] = {
                    name: oneLine.name,
                    clip: true,
                    label: {
                        show: !!this.config.barLabels,
                        position:
                            this.config.barLabels === 'topover'
                                ? 'top'
                                : this.config.barLabels === 'topunder'
                                  ? 'insideTop'
                                  : this.config.barLabels === 'bottom'
                                    ? 'insideBottom'
                                    : 'inside',
                        formatter: (value: CallbackDataParams): string => this.yFormatter(value, i, true),
                        color: this.config.barFontColor || (this.themeType === 'dark' ? '#fff' : '#000'),
                        fontSize: parseInt(this.config.barFontSize as unknown as string, 10) || undefined,
                    },
                    barWidth: parseInt(this.config.barWidth as unknown as string, 10) || undefined,
                    // xAxisIndex: 0,
                    // Only the bars that really share a Y-axis are stacked on each other. Without the
                    // index in the name, a line with an own axis would be stacked on a line of another
                    // axis, which puts it at a height that belongs to a different scale.
                    stack: stacked ? `total${yAxisIndex}` : undefined,
                    // Without a stack echarts puts the bars side by side, and this gap of minus one bar
                    // width moves all of them onto the same place
                    barGap: this.config.barMode === 'overlap' ? '-100%' : undefined,
                    silent: true,
                    // Without this every bar hangs on the axis of the first line: a line with 0..120 °C
                    // and one with 0..5 kWh were drawn on the same scale, so the second one was pressed
                    // flat on the bottom while its own axis stayed empty
                    yAxisIndex,
                    type: 'bar',
                    // showSymbol: oneLine.chartType === 'scatterplot' || oneLine.points,
                    // hoverAnimation: false,
                    animation: false,
                    // step: oneLine.chartType === 'steps' ? 'end' : (oneLine.chartType === 'stepsStart' ? 'start' : undefined) ,
                    // smooth: oneLine.chartType === 'spline',
                    data: data[i],
                    // With two colors the bars are colored by `visualMap`, an own color would win against it
                    color: ChartOption.hasTwoColors(oneLine) ? undefined : color,
                };
                return cfg;
            } else if (oneLine.chartType === 'polar') {
                const cfg: RegisteredSeriesOption['radar'] = {
                    // name: oneLine.name,
                    clip: true,
                    ttt: 84,
                    label: {
                        show: !!this.config.barLabels,
                        position:
                            this.config.barLabels === 'topover'
                                ? 'top'
                                : this.config.barLabels === 'topunder'
                                  ? 'insideTop'
                                  : this.config.barLabels === 'bottom'
                                    ? 'insideBottom'
                                    : 'inside',
                        formatter: (value: CallbackDataParams): string => this.yFormatter(value, i, true),
                        color: this.config.barFontColor || (this.themeType === 'dark' ? '#fff' : '#000'),
                        fontSize: parseInt(this.config.barFontSize as unknown as string, 10) || undefined,
                    },
                    stack: anyNotOwnAxis ? 'total' : undefined,
                    silent: true,
                    type: 'radar',
                    animation: false,
                    // @ts-expect-error fix later!
                    data: data[i] as BarSeries,
                    color,
                };
                return cfg;
            }
            let cfg: RegisteredSeriesOption['scatter'] | RegisteredSeriesOption['line'];
            oneLine.symbolSize = parseInt(oneLine.symbolSize as unknown as string, 10) || 3;

            if (oneLine.chartType === 'scatterplot') {
                const _cfg: RegisteredSeriesOption['scatter'] = {
                    name: oneLine.name,
                    clip: true,
                    xAxisIndex: lineXAxisIndex,

                    silent: true,
                    yAxisIndex,
                    type: 'scatter',
                    // hoverAnimation: false,
                    animation: false,
                    data: this.convertData(data as LineSeries[], i, yAxisIndex),
                    itemStyle: { color },
                    // A scatter plot consists of its symbols alone. For a line they are an addition
                    // that "show points" switches on, here they are the whole drawing: with
                    // `symbol: 'none'` the chart stays empty, however much data it carries
                    symbolSize: oneLine.symbolSize,
                    symbol: 'circle',
                    emphasis: {
                        scale: false,
                        focus: 'none',
                        disabled: true, // what is that?
                    },
                };
                cfg = _cfg;
            } else {
                const _cfg: RegisteredSeriesOption['line'] = {
                    name: oneLine.name,
                    clip: true,
                    xAxisIndex: lineXAxisIndex,

                    silent: true,
                    yAxisIndex,
                    type: 'line',
                    // hoverAnimation: false,
                    animation: false,
                    step:
                        oneLine.chartType === 'steps'
                            ? 'end'
                            : oneLine.chartType === 'stepsStart'
                              ? 'start'
                              : undefined,
                    smooth: oneLine.chartType === 'spline',
                    data: this.convertData(data as LineSeries[], i, yAxisIndex),
                    itemStyle: { color },
                    symbolSize: oneLine.points ? oneLine.symbolSize : undefined,
                    symbol: oneLine.points ? 'circle' : 'none',
                    emphasis: {
                        scale: false,
                        focus: 'none',
                        disabled: true, // what is that?
                        lineStyle: {
                            width: oneLine.thickness,
                            shadowBlur: oneLine.shadowsize ? oneLine.shadowsize + 1 : 0,
                            shadowOffsetY: oneLine.shadowsize ? oneLine.shadowsize + 1 : 0,
                            shadowColor: color,
                            type: oneLine.dashes ? 'dashed' : oneLine.lineStyle || 'solid',
                        },
                    },
                    lineStyle: {
                        width: oneLine.thickness,
                        shadowBlur: oneLine.shadowsize ? oneLine.shadowsize + 1 : 0,
                        shadowOffsetY: oneLine.shadowsize ? oneLine.shadowsize + 1 : 0,
                        shadowColor: color,
                        type: oneLine.dashes ? 'dashed' : oneLine.lineStyle || 'solid',
                    },
                };
                if (parseFloat(oneLine.fill as unknown as string)) {
                    if (ChartOption.hasTwoColors(oneLine)) {
                        // `visualMap` colors the line and the area, but only if no own area color is set
                        _cfg.areaStyle = { opacity: parseFloat(oneLine.fill as unknown as string) || 0 };
                    } else {
                        let _color: string | LinearGradientObject;
                        if (!this.isTouch) {
                            _color = getGradient(color);
                        } else {
                            _color = color;
                        }
                        _cfg.areaStyle = {
                            color: _color,
                            opacity: parseFloat(oneLine.fill as unknown as string) || 0,
                        };
                    }
                }
                cfg = _cfg;
            }
            return cfg;
        });

        if (lineXAxisIndex) {
            this.addBarsToYAxes(data);
        }

        return series.concat(this.getSumSeries(data, stacked));
    }

    /** Are bars that share a Y-axis drawn on each other? That is the default, also for older presets. */
    isBarsStacked(): boolean {
        return this.config.barMode !== 'sideBySide' && this.config.barMode !== 'overlap';
    }

    /**
     * Make the Y-axes that lines share with bars big enough for the bars too.
     *
     * Only `convertData` collects the value range of an axis, and it reads only the lines. An axis with
     * nothing but bars has no range and echarts scales it itself, but an axis with a line would cut off
     * every bar above the line. Stacked bars of an axis add up, separately above and below zero. Bars
     * that are not stacked only need the room of the highest one. All bars start at zero.
     *
     * @param data the values of all lines
     */
    addBarsToYAxes(data: BarAndLineSeries[]): void {
        const stacks: Record<number, { above: number[]; below: number[] }> = {};
        const stacked = this.isBarsStacked();

        this.config.l.forEach((oneLine, i) => {
            const yAxisIndex = ChartOption.getCommonAxis(oneLine.commonYAxis, i);
            if (oneLine.chartType !== 'bar' || !this.chart.yAxis[yAxisIndex]) {
                return;
            }
            stacks[yAxisIndex] ||= { above: [], below: [] };
            const { above, below } = stacks[yAxisIndex];
            ((data[i] as BarSeries) || []).forEach((value, category) => {
                if (typeof value === 'number' && Number.isFinite(value)) {
                    if (value > 0) {
                        above[category] = stacked
                            ? (above[category] || 0) + value
                            : Math.max(above[category] || 0, value);
                    } else {
                        below[category] = stacked
                            ? (below[category] || 0) + value
                            : Math.min(below[category] || 0, value);
                    }
                }
            });
        });

        Object.keys(stacks).forEach(key => {
            const yAxisIndex = parseInt(key, 10);
            const yAxis = this.chart.yAxis[yAxisIndex];
            // The arrays have holes for the intervals without a value, `filter` skips them
            yAxis.min = Math.min(
                (yAxis.min as number) ?? 0,
                0,
                ...stacks[yAxisIndex].below.filter(value => value !== undefined),
            );
            yAxis.max = Math.max(
                (yAxis.max as number) ?? 0,
                0,
                ...stacks[yAxisIndex].above.filter(value => value !== undefined),
            );
        });
    }

    /**
     * One empty bar per stack that carries the sum of the stack as its label.
     *
     * echarts knows no label for a whole stack, only one per segment. A segment of the height zero at
     * the end of the stack therefore carries it: its `top` is the top of everything below it. The
     * series is appended behind all lines, so it is stacked last and every index that points into
     * `config.l` keeps pointing at the same series.
     *
     * echarts piles positive and negative values separately, and a zero lands on the pile of the last
     * bar. If that bar is negative, the sum would be written into the bars. So with negative values the
     * segment gets a sign: it belongs on top of the positive pile, or, if there is none, below the
     * negative one.
     */
    getSumSeries(data: BarAndLineSeries[], stacked: boolean): RegisteredSeriesOption['bar'][] {
        if (!this.config.barSum || !stacked || this.isBarPerLine()) {
            return [];
        }

        // Which bars end up on the same stack? Only the ones that really share a Y-axis
        const stacks: Record<number, number[]> = {};
        this.config.l.forEach((oneLine, i) => {
            if (oneLine.chartType !== 'bar') {
                return;
            }
            const yAxisIndex = ChartOption.getCommonAxis(oneLine.commonYAxis, i);
            stacks[yAxisIndex] = stacks[yAxisIndex] || [];
            stacks[yAxisIndex].push(i);
        });

        // echarts draws a label in 12 px if no size is configured
        const fontSize = parseInt(this.config.barFontSize as unknown as string, 10) || 12;

        return (
            Object.keys(stacks)
                .map(key => parseInt(key, 10))
                // A stack of one bar would only repeat the value that the bar already shows
                .filter(yAxisIndex => stacks[yAxisIndex].length > 1)
                .map((yAxisIndex): RegisteredSeriesOption['bar'] => {
                    const lines = stacks[yAxisIndex];
                    const length = lines.reduce((max, i) => Math.max(max, (data[i] as BarSeries)?.length || 0), 0);

                    const sums: (number | null)[] = [];
                    const signs: (-1 | 0 | 1)[] = [];
                    for (let category = 0; category < length; category++) {
                        let sum: number | null = null;
                        let positive = false;
                        let negative = false;
                        for (const i of lines) {
                            const value = (data[i] as BarSeries)?.[category];
                            // A gap in one of the lines must not turn the whole sum into a zero
                            if (typeof value === 'number' && Number.isFinite(value)) {
                                sum = (sum || 0) + value;
                                positive ||= value > 0;
                                negative ||= value < 0;
                            }
                        }
                        sums.push(sum);
                        signs.push(!negative ? 0 : positive ? 1 : -1);
                    }

                    return {
                        id: `${SUM_SERIES_ID}${yAxisIndex}`,
                        // Not in `legend.data`, so the sum gets no entry of its own in the legend
                        name: `${SUM_SERIES_ID}${yAxisIndex}`,
                        type: 'bar',
                        stack: `total${yAxisIndex}`,
                        yAxisIndex,
                        barWidth: parseInt(this.config.barWidth as unknown as string, 10) || undefined,
                        silent: true,
                        animation: false,
                        // Nothing to see, the segment is only the anchor of the label
                        data: sums.map((sum, category) => {
                            if (sum === null) {
                                return null;
                            }
                            return signs[category] === -1
                                ? { value: -SUM_SEGMENT, label: { position: 'bottom', offset: [0, 0] } }
                                : signs[category] * SUM_SEGMENT;
                        }),
                        itemStyle: { color: 'transparent', borderWidth: 0 },
                        label: {
                            show: true,
                            position: 'top',
                            // With "top over" the uppermost bar writes its own value at the top of the
                            // stack as well, so the sum moves one line further up instead of onto it
                            offset: this.config.barLabels === 'topover' ? [0, -(fontSize + 2)] : undefined,
                            // The unit and the decimals of the line that owns the axis: all bars of a stack
                            // share that axis and therefore its unit
                            formatter: (value: CallbackDataParams): string =>
                                sums[value.dataIndex] === null
                                    ? ''
                                    : this.yFormatter(sums[value.dataIndex], yAxisIndex, true),
                            color: this.config.barFontColor || (this.themeType === 'dark' ? '#fff' : '#000'),
                            fontSize,
                        },
                        legendHoverLink: false,
                    };
                })
        );
    }

    /**
     * Is this line drawn in two colors, depending on the value? Radar has no value axis to compare with.
     *
     * @param oneLine configuration of the line
     */
    static hasTwoColors(oneLine: ChartLineConfigMore): boolean {
        return !!oneLine.colorNegative && oneLine.chartType !== 'polar';
    }

    /**
     * The chart draws one bar per line instead of one bar per time interval: the category axis carries
     * the names of the lines and every bar is the last value of its own line. Together with the
     * aggregation "current value" that is the list of data points the user asked for in #235.
     */
    isBarPerLine(): boolean {
        if (this.config.chartMode) {
            return this.config.chartMode === 'barCurrent';
        }
        // A config that did not go through `normalizeConfig` still carries the old checkbox
        return !!this.config.barPerLine && !!this.config.l.find(oneLine => oneLine.chartType === 'bar');
    }

    /**
     * Is the whole chart one radar instead of a course over time?
     *
     * The lines carry `chartType: 'polar'` as they always did - that is what the model and the series
     * builder read. The mode is the front of it, so the user picks it where the other whole-chart
     * modes stand.
     */
    isRadar(): boolean {
        if (this.config.chartMode) {
            return this.config.chartMode === 'radar';
        }
        // A config that did not go through `normalizeConfig` only has the line type
        return !!this.config.l.find(oneLine => oneLine.chartType === 'polar');
    }

    /** Is the whole chart a gauge - rings or a speedometer - instead of a course over time? */
    isGauge(): boolean {
        return this.config.chartMode === 'gauge';
    }

    /** Is the whole chart one ring of current values instead of a course over time? */
    isDonut(): boolean {
        return this.config.chartMode === 'donut';
    }

    /**
     * Does the chart draw bars and lines over the same time range?
     *
     * The modes that show one value per line build their series themselves and whatever type a line
     * still carries means nothing there.
     */
    hasBarsAndLines(): boolean {
        if (this.isBarPerLine() || this.isRadar() || this.isGauge() || this.isDonut()) {
            return false;
        }
        return (
            this.config.l.some(oneLine => oneLine.chartType === 'bar') &&
            this.config.l.some(oneLine => oneLine.chartType !== 'bar' && oneLine.chartType !== 'polar')
        );
    }

    /**
     * The X-axis of the lines in a chart with bars.
     *
     * Bars stand on a category axis, and there echarts takes a number as the index of a category: a
     * line with its `[time stamp, value]` would land billions of pixels beside the chart. So the lines
     * get an own invisible time axis that spans exactly the same range as the categories. The bars
     * are all equally wide, so a line only drifts by the small difference between intervals of unequal
     * length: a month of 28 instead of 31 days or the day of a daylight saving switch.
     *
     * @param categories the start of every bar
     */
    getTimeAxisOfLines(categories: number[]): XAXisOption {
        let min: number | undefined;
        let max: number | undefined;
        if (categories?.length) {
            min = categories[0];
            const end = new Date(categories[categories.length - 1]);
            if (this.config.aggregateBar === 43200) {
                end.setMonth(end.getMonth() + 1);
            } else {
                // setMinutes works on the local time, like the walk that built the categories
                end.setMinutes(end.getMinutes() + this.config.aggregateBar);
            }
            max = end.getTime();
        }
        return {
            type: 'time',
            show: false,
            min,
            max,
            // The tooltip reads this axis too, but the pointer of the category axis is the visible one
            axisPointer: { type: 'none' },
        };
    }

    /**
     * The last value of a series that is really there. A chart that shows one value per line needs
     * exactly this: the newest state of the data point, whatever aggregation produced the series.
     */
    static getLastValue(data: unknown[]): unknown {
        for (let i = data?.length - 1; i >= 0; i--) {
            if (data[i] !== undefined && data[i] !== null) {
                return data[i];
            }
        }
        return null;
    }

    /**
     * Build one `visualMap` per line that is drawn in two colors, e.g. green while a battery is charging
     * and red while it is discharging. echarts colors every point by its value, so one single data source
     * is enough and the chart shows one line and one entry in the legend.
     */
    getVisualMap(): PiecewiseVisualMapOption[] | undefined {
        const visualMap: PiecewiseVisualMapOption[] = [];

        this.config.l.forEach((oneLine, i) => {
            if (!ChartOption.hasTwoColors(oneLine)) {
                return;
            }
            const threshold = parseFloat(oneLine.colorThreshold as unknown as string) || 0;
            // 0 is the time and 1 is the value
            const common: PiecewiseVisualMapOption = {
                type: 'piecewise',
                show: false,
                seriesIndex: i,
                dimension: 1,
            };
            const positiveColor = this.chart.seriesColors?.[i] || oneLine.color;

            if (oneLine.chartType === 'bar') {
                // Bars stand on a category axis, there echarts can handle open borders
                visualMap.push({
                    ...common,
                    pieces: [
                        { gt: threshold, color: positiveColor },
                        { lte: threshold, color: oneLine.colorNegative },
                    ],
                });
                return;
            }

            // For lines echarts builds a gradient along the axis out of the pieces, and open borders
            // (`gt`/`lte`) deliver no color stop for it, which lets `getVisualGradient` throw. So the
            // pieces get real borders, generously extended so that no value can fall out of them.
            const yAxis = this.chart.yAxis[ChartOption.getCommonAxis(oneLine.commonYAxis, i)];
            const min = Math.min(typeof yAxis?.min === 'number' ? yAxis.min : threshold, threshold);
            const max = Math.max(typeof yAxis?.max === 'number' ? yAxis.max : threshold, threshold);
            const reserve = (max - min || Math.abs(threshold) || 1) * 10;

            visualMap.push({
                ...common,
                pieces: [
                    // A value exactly on the threshold belongs to the first piece
                    { min: threshold, max: max + reserve, color: positiveColor },
                    { min: min - reserve, max: threshold, color: oneLine.colorNegative },
                ],
            });
        });

        return visualMap.length ? visualMap : undefined;
    }

    getXAxis(categories: number[]): XAXisOption[] {
        if (this.config.l.find(l => l.chartType === 'bar')) {
            // A category axis knows no `splitNumber`. There the number of the ticks is given by how many
            // categories are skipped between two of them: `0` labels every category, `1` every second
            // one. So the wish for N ticks becomes the corresponding step width.
            const xTicks = parseInt(this.config.l[0].xticks as unknown as string, 10) || 0;
            const interval =
                xTicks && categories?.length ? Math.max(Math.ceil(categories.length / xTicks) - 1, 0) : undefined;

            const xAxis: XAXisOption = {
                type: 'category',
                // Without history there are no categories, e.g. with the aggregation "current value"
                data: (categories || []).map(i => `b${i}`),
                splitLine: {
                    show: !this.config.grid_hideX,
                    lineStyle:
                        this.config.l[0].xaxe === 'off'
                            ? { color: 'rgba(0,0,0,0)', type: 'dashed' }
                            : this.config.grid_color
                              ? {
                                    color: this.config.grid_color,
                                    type: 'dashed',
                                }
                              : { type: 'dashed' },
                },
                position: this.config.l[0].xaxe === 'top' ? 'top' : 'bottom',
                axisTick: {
                    // Keep the ticks under their labels
                    interval,
                    lineStyle:
                        this.config.l[0].xaxe === 'off'
                            ? { color: 'rgba(0,0,0,0)' }
                            : this.config.x_ticks_color
                              ? { color: this.config.x_ticks_color }
                              : undefined,
                },
                axisLabel: {
                    show: !this.compact,
                    interval,
                    formatter: (value: string, _index: number) =>
                        this.xFormatter(value, _index, this.config.l[0].xaxe === 'top'),
                    fontSize: parseInt(this.config.x_labels_size as unknown as string, 10) || 12,
                    color: this.config.l[0].xaxe === 'off' ? 'rgba(0,0,0,0)' : this.config.x_labels_color || undefined,
                    rich: {
                        a: {
                            fontWeight: 'bold',
                        },
                        b: {
                            opacity: 0,
                        },
                    },
                },
            };

            return this.hasBarsAndLines() ? [xAxis, this.getTimeAxisOfLines(categories)] : [xAxis];
        }

        const xAxis: XAXisOption = {
            type: 'time',
            splitLine: {
                show: !this.config.grid_hideX,
                lineStyle:
                    this.config.l[0].xaxe === 'off'
                        ? { color: 'rgba(0,0,0,0)', type: 'dashed' }
                        : this.config.grid_color
                          ? {
                                color: this.config.grid_color,
                                type: 'dashed',
                            }
                          : { type: 'dashed' },
            },
            splitNumber: parseInt(this.config.l[0].xticks as unknown as string, 10) || undefined,
            position: this.config.l[0].xaxe === 'top' ? 'top' : 'bottom',
            min: this.chart.xMin,
            max: this.chart.xMax,
            axisTick: {
                lineStyle:
                    this.config.l[0].xaxe === 'off'
                        ? { color: 'rgba(0,0,0,0)' }
                        : this.config.x_ticks_color
                          ? { color: this.config.x_ticks_color }
                          : undefined,
            },
            axisLabel: {
                show: !this.compact,
                formatter: (value, _index) => this.xFormatter(value, _index, this.config.l[0].xaxe === 'top'),
                fontSize: parseInt(this.config.x_labels_size as unknown as string, 10) || 12,
                color: this.config.l[0].xaxe === 'off' ? 'rgba(0,0,0,0)' : this.config.x_labels_color || undefined,
                rich: {
                    a: {
                        fontWeight: 'bold',
                    },
                    b: {
                        opacity: 0,
                    },
                },
            },
        };

        return [xAxis];
    }

    getYAxis(): YAXisOption[] {
        return this.config.l.map((oneLine, chartIndex) => {
            if (!oneLine || ((oneLine.commonYAxis as unknown as string) !== '' && oneLine.commonYAxis !== undefined)) {
                return {};
            }

            let yMin = parseFloat(oneLine.min as unknown as string);
            let yMax = parseFloat(oneLine.max as unknown as string);

            const yAxis = this.chart.yAxis;
            if (yAxis[chartIndex]) {
                const dataMin = yAxis[chartIndex].min as number;
                const dataMax = yAxis[chartIndex].max as number;
                const diff = dataMax - dataMin;
                if (Number.isNaN(yMin)) {
                    // auto calculate
                    yMin = dataMin - diff * 0.1; // min - 10%
                    if (diff > 25000) {
                        yMin = Math.floor(yMin / 10000) * 10000;
                    } else if (diff > 5000) {
                        yMin = Math.floor(yMin / 1000) * 1000;
                    } else if (diff > 200) {
                        yMin = Math.floor(yMin / 100) * 100;
                    } else if (diff > 30) {
                        yMin = Math.floor(yMin / 10) * 10;
                    } else if (diff > 10) {
                        yMin = Math.floor(yMin);
                    } else if (diff > 1) {
                        yMin = Math.floor(yMin * 10) / 10;
                    } else if (diff > 0) {
                        // A range of 1 or less was left as the reserve made it, with all the noise
                        // of floating point - the axis printed "15.450000000000001". One digit more
                        // than the range has keeps the step below the reserve of 10%.
                        yMin = roundBorder(yMin, 10 ** (1 - Math.floor(Math.log10(diff))), false);
                    }
                    // The reserve and the rounding must not open a negative area that holds no value at
                    // all. A line that really needs the place below zero sets its own minimum.
                    if (dataMin >= 0 && yMin < 0) {
                        yMin = 0;
                    }
                }
                if (Number.isNaN(yMax)) {
                    // auto calculate
                    yMax = dataMax + diff * 0.1; // max + 10%
                    if (diff > 25000) {
                        yMax = Math.ceil(yMax / 10000) * 10000;
                    } else if (diff > 5000) {
                        yMax = Math.ceil(yMax / 1000) * 1000;
                    } else if (diff > 200) {
                        yMax = Math.ceil(yMax / 100) * 100;
                    } else if (diff > 30) {
                        yMax = Math.ceil(yMax / 10) * 10;
                    } else if (diff > 10) {
                        yMax = Math.ceil(yMax);
                    } else if (diff > 1) {
                        yMax = Math.floor(yMax * 10) / 10;
                    } else if (diff > 0) {
                        yMax = roundBorder(yMax, 10 ** (1 - Math.floor(Math.log10(diff))), true);
                    }
                    // The same on the other side for values that are never positive
                    if (dataMax <= 0 && yMax > 0) {
                        yMax = 0;
                    }
                }
            } else {
                if (Number.isNaN(yMin)) {
                    yMin = undefined;
                }
                if (Number.isNaN(yMax)) {
                    yMax = undefined;
                }
            }

            let color: string | undefined =
                oneLine.yaxe === 'off' ? 'rgba(0,0,0,0)' : this.config.grid_color || undefined;
            if (oneLine.yaxe === 'leftColor' || oneLine.yaxe === 'rightColor') {
                // not from the series: bars have no `itemStyle`, and with two colors no color at all
                color = this.chart.seriesColors[chartIndex];
            }

            // yAxisOffset shifts the Y-axis label strip left or right so multiple
            // axes on the same side don't overlap each other.
            // Positive values move a "left" axis further left, or a "right" axis
            // further right (identical to the Apache ECharts `offset` property).
            const yAxisOffset: number = parseFloat(oneLine.yAxisOffset as unknown as string) || 0;

            // A logarithmic axis knows no zero and no negative value. echarts leaves such points out,
            // and a `min` of 0 as well, so both borders are only handed over if they can be drawn
            const logarithmic = !!oneLine.logarithmic;

            return {
                type: logarithmic ? 'log' : 'value',
                logBase: logarithmic ? 10 : undefined,
                min: logarithmic && !(yMin > 0) ? undefined : yMin,
                max: logarithmic && !(yMax > 0) ? undefined : yMax,
                offset: yAxisOffset,
                position:
                    oneLine.yaxe === 'left' || oneLine.yaxe === 'off' || oneLine.yaxe === 'leftColor'
                        ? 'left'
                        : oneLine.yaxe === 'right' || oneLine.yaxe === 'rightColor'
                          ? 'right'
                          : !chartIndex
                            ? 'left'
                            : 'right', // by default, only the first line is on the left
                splitLine: !chartIndex
                    ? {
                          // grid has only first line
                          show: !this.config.grid_hideY,
                          lineStyle: {
                              color: color || undefined,
                              type: 'dashed',
                          },
                      }
                    : undefined,
                splitNumber: parseInt(oneLine.yticks as unknown as string, 10) || undefined,
                axisLabel: {
                    show: !this.compact,
                    // The type of the axis is only known at runtime now, so echarts cannot hand the
                    // type of the parameter over any more
                    formatter: (value: number): string => this.yFormatter(value, chartIndex, true, false, false, true),
                    color:
                        oneLine.yaxe === 'off' || oneLine.yaxe === 'leftColor' || oneLine.yaxe === 'rightColor'
                            ? color
                            : this.config.y_labels_color || undefined,
                    fontSize: parseInt(this.config.y_labels_size as unknown as string, 10) || 12,
                },
                axisTick: {
                    alignWithLabel: true,
                    lineStyle: color
                        ? { color }
                        : this.config.y_ticks_color
                          ? { color: this.config.y_ticks_color }
                          : undefined,
                },
            };
        });
    }

    getMarkings(options: EChartsOption): EChartsOption {
        // fill markings
        this.config.marks?.forEach(oneMark => {
            if (!oneMark) {
                return;
            }
            const lowerLimitFloat =
                oneMark.lowerValue !== undefined ? oneMark.lowerValue : parseFloat(oneMark.lowerValueOrId as string);
            const upperLimitFloat =
                oneMark.upperValue !== undefined ? oneMark.upperValue : parseFloat(oneMark.upperValueOrId as string);
            const isLowerNumber = lowerLimitFloat !== null && !Number.isNaN(lowerLimitFloat);
            const isUpperNumber = upperLimitFloat !== null && !Number.isNaN(upperLimitFloat);

            const series = (
                options.series as (
                    | RegisteredSeriesOption['radar']
                    | RegisteredSeriesOption['line']
                    | RegisteredSeriesOption['scatter']
                    | RegisteredSeriesOption['bar']
                )[]
            )[oneMark.lineId];

            if (!series) {
                console.error('Mark line has no chart line');
                return;
            }
            // not from the series: bars have no `itemStyle`
            const markColor = this.chart.seriesColors[Number(oneMark.lineId)];

            if (isLowerNumber && isUpperNumber) {
                // area
                series.markArea = series.markArea || {
                    data: [],
                };
                series.markArea.data.push([
                    {
                        yAxis: lowerLimitFloat,
                        // No `name` here on purpose: echarts would draw it a second time in the middle
                        // of the area, in its own default color. The text belongs to the border line.
                        itemStyle: {
                            color: oneMark.color || markColor,
                            borderWidth: 0,
                            opacity: parseFloat(oneMark.fill as unknown as string) || 0,
                        },
                    },
                    {
                        yAxis: upperLimitFloat,
                    },
                ]);
            }
            if (isLowerNumber || isUpperNumber) {
                // An area has two border lines, but the mark has only one text. It is drawn at the
                // first line, so it does not appear twice.
                let textIsPlaced = false;
                for (let i = 0; i < 2; i++) {
                    if (!i && !isUpperNumber) {
                        continue;
                    } else if (i && !isLowerNumber) {
                        continue;
                    }
                    const limitFloat = i ? lowerLimitFloat : upperLimitFloat;
                    series.markLine = series.markLine || {
                        symbol: ['none', 'none'],
                        data: [],
                    };

                    const showText = !!oneMark.text && !textIsPlaced;
                    if (showText) {
                        textIsPlaced = true;
                    }

                    series.markLine.data.push({
                        yAxis: limitFloat,
                        name: oneMark.text,
                        lineStyle: {
                            color: oneMark.color || markColor,
                            width: parseFloat(oneMark.ol as unknown as string) || 1,
                            shadowBlur: parseFloat(oneMark.os as unknown as string)
                                ? parseFloat(oneMark.os as unknown as string) + 1
                                : 0,
                            shadowOffsetY: parseFloat(oneMark.os as unknown as string)
                                ? parseFloat(oneMark.os as unknown as string) + 1
                                : 0,
                            shadowColor: oneMark.color,
                            type: oneMark.lineStyle || 'solid',
                        },
                        label: {
                            show: showText,
                            formatter: param => param.name,
                            position:
                                oneMark.textPosition === 'r'
                                    ? 'end'
                                    : oneMark.textPosition === 'l'
                                      ? 'start'
                                      : oneMark.textPosition || 'start',
                            distance: [
                                oneMark.textPosition === 'r' || oneMark.textPosition === 'l'
                                    ? -1 * oneMark.textOffset || -35
                                    : parseFloat(oneMark.textOffset as unknown as string) || 0,
                                0,
                            ],
                            fontStyle: 'normal',
                            color: oneMark.textColor || '#FFF',
                            fontSize: oneMark.textSize || undefined,
                        },
                    });

                    // A marking outside of the data must stay visible, so its axis is widened for it.
                    //
                    // The axis is the one of the marked line, or the one it shares with another line,
                    // and never simply the first of the chart. Both borders of an area run through
                    // here, so the axis may only grow: the lower border must not pull it back over the
                    // upper one. An axis whose owner carries an own minimum or maximum stays untouched.
                    const markedLine = this.config.l[oneMark.lineId];
                    if (markedLine) {
                        const axisIndex = ChartOption.getCommonAxis(markedLine.commonYAxis, oneMark.lineId);
                        const axis = (options.yAxis as YAXisOption[])[axisIndex];
                        const axisOwner = this.config.l[axisIndex] || markedLine;
                        // The data of the lines that share the axis, not of the marked line alone
                        const dataRange = this.chart.yAxis[axisIndex];

                        if (axis && dataRange) {
                            // if the minimum isn't set
                            if (
                                Number.isNaN(parseFloat(axisOwner.min as unknown as string)) &&
                                (dataRange.min as number) > limitFloat &&
                                limitFloat < 0 &&
                                (typeof axis.min !== 'number' || axis.min > limitFloat)
                            ) {
                                axis.min = limitFloat;
                            }
                            if (
                                Number.isNaN(parseFloat(axisOwner.max as unknown as string)) &&
                                (dataRange.max as number) < limitFloat &&
                                (typeof axis.max !== 'number' || axis.max < limitFloat)
                            ) {
                                axis.max = limitFloat;
                            }
                        }
                    }
                }
            }
        });

        return options;
    }

    /**
     * How many digits after the comma a value shows.
     *
     * The line decides it, and if it does not, the chart does. The value of the chart used to be
     * read by nobody although `normalizeConfig` has always been filling it in, so a line without an
     * own setting printed whatever the aggregation produced - down to `434.32000000000005`.
     *
     * The ticks of an axis are round numbers that echarts has already chosen, and a chart-wide
     * default would only hang zeros onto them ("50.00 MB" instead of "50 MB"). There only the
     * setting of the line counts, exactly as it always did - `lineDigitsOnly` says so.
     */
    getAfterComma(line: number, lineDigitsOnly?: boolean): number | undefined {
        const ofLine = this.config.l[line]?.afterComma;
        if (ofLine !== undefined && ofLine !== null) {
            return ofLine;
        }
        if (lineDigitsOnly) {
            return undefined;
        }
        return this.config.afterComma === null ? undefined : this.config.afterComma;
    }

    yFormatter(
        val: CallbackDataParams | ioBroker.StateValue,
        line: number,
        withUnit?: boolean,
        interpolated?: boolean,
        forAxis?: boolean,
        /**
         * Only the digits of the line count. The ticks of an axis are already round numbers, and the
         * digits of the chart would only hang zeros onto them
         */
        lineDigitsOnly?: boolean,
    ): string {
        let simpleValue: string | number | null | undefined | boolean;
        if (val && typeof val === 'object') {
            if (val.seriesType !== 'bar' && val.seriesType !== 'polar') {
                withUnit = false;
            }
            if (val.seriesType === 'polar') {
                line = val.dimensionIndex;
            }
            simpleValue = val.value as string | number;
        } else {
            simpleValue = val as ioBroker.StateValue;
        }

        // If mapping exist for state values
        if (this.config.l[line].states) {
            let strNumValue: number | string;
            if (simpleValue === true) {
                strNumValue = 1;
            } else if (simpleValue === false) {
                strNumValue = 0;
            } else {
                strNumValue = simpleValue;
            }

            const state = (this.config.l[line].states as Record<string, string>)[strNumValue];
            if (state !== null && state !== undefined) {
                return state.toString();
            }
            if (forAxis) {
                // find the nearest state
                const values = Object.keys(this.config.l[line].states).sort();
                for (let i = 0; i < values.length; i++) {
                    if (strNumValue < values[i]) {
                        return (this.config.l[line].states as Record<string, string>)[values[i]].toString();
                    }
                }
                return (this.config.l[line].states as Record<string, string>)[values[values.length - 1]].toString();
            }
            return ''; // do not show 1.1 or 0.8 for enum
        }

        if (this.config.l[line].type === 'boolean') {
            if (simpleValue === 0 || simpleValue === '0' || simpleValue === 'false' || simpleValue === false) {
                return this.config.l[line].falseText || 'FALSE';
            }
            if (simpleValue === 1 || simpleValue === '1' || simpleValue === 'true' || simpleValue === true) {
                return this.config.l[line].trueText || 'TRUE';
            }
            if (forAxis) {
                // find the nearest state
                return (simpleValue as number) >= 0.5
                    ? this.config.l[line].trueText || 'TRUE'
                    : this.config.l[line].falseText || 'FALSE';
            }
            return ''; // do not show 1.1 or 0.8 for boolean
        }

        if (simpleValue === null || simpleValue === undefined) {
            return '';
        }

        // A line does not have to carry a unit - without this the word "undefined" was hung onto
        // every one of its values
        const unit = withUnit ? this.config.l[line].unit || '' : '';

        const afterComma = this.getAfterComma(line, lineDigitsOnly);
        if (afterComma !== undefined && afterComma !== null) {
            simpleValue = parseFloat(simpleValue as string);
            if (this.config.useComma) {
                return simpleValue.toFixed(afterComma).replace('.', ',') + unit;
            }
            return simpleValue.toFixed(afterComma) + unit;
        }
        if (interpolated) {
            simpleValue = Math.round((simpleValue as number) * 10000) / 10000;
        }
        // Without a number of digits the value is printed as it is, and the sum or the border an
        // axis computed may carry the noise of floating point ("15.450000000000001")
        if (typeof simpleValue === 'number' && isFinite(simpleValue)) {
            simpleValue = withoutNoise(simpleValue);
        }

        if (this.config.useComma) {
            simpleValue = parseFloat(simpleValue as string) || 0;
            simpleValue = simpleValue.toString().replace('.', ',') + unit;
            return simpleValue;
        }
        return simpleValue.toString() + unit;
    }

    isXLabelHasBreak(): boolean {
        if (this.config.timeFormat) {
            return this.config.timeFormat.replace(BR_TAG, '\n').includes('\n');
        }
        if (this.chart.withSeconds) {
            return true;
        }
        if (this.chart.withTime) {
            return true;
        }
        return true;
    }

    /**
     * How much place the labels of the X-axis need.
     *
     * The labels of a time axis have two lines: time and date, or day and year. Below them, the axis
     * line and its ticks need some place too. This used to be the constant 40 (two lines) or 24 (one
     * line), which is only enough for the default font size of 12 pixels and cut the date off for
     * bigger ones. The factors below deliver exactly those two numbers for 12 pixels.
     */
    /**
     * The image, the range and the CSV button and the arrow that steps forward hang over the right edge of
     * the chart, so the grid has to leave a place for them. A new button of that row belongs in this check too.
     */
    hasRightToolbar(): boolean {
        return (
            this.config.export === true ||
            (this.config.export as unknown as string) === 'true' ||
            !!this.config.exportData ||
            !!this.config.rangeSelector ||
            ChartOption.hasStepButtons(this.config, this.compact)
        );
    }

    /** The arrow that steps back stands left of the Y-axis, so the grid moves aside for it */
    getLeftToolbarWidth(): number {
        return ChartOption.hasStepButtons(this.config, this.compact) ? STEP_BUTTON_WIDTH : 0;
    }

    /**
     * Does the chart show a course over a time axis, that can be zoomed, panned and stepped? Bars stand on an
     * axis of categories, and a donut, a gauge or a radar shows one value per line.
     */
    static hasTimeAxis(config: ChartConfigMore): boolean {
        const mode = config.chartMode;
        if (mode === 'donut' || mode === 'barCurrent' || mode === 'gauge' || mode === 'radar') {
            return false;
        }
        return !config.l?.find(item => item.chartType === 'bar' || item.chartType === 'polar');
    }

    /**
     * Are the arrows shown that step the time range back and forward? Unlike the pan, they work for bars too:
     * the step reads the next window, it does not move the axis. A donut, a gauge, a radar and one bar per
     * line show one value per line and have no time range to step through.
     */
    static hasStepButtons(config: ChartConfigMore, compact?: boolean): boolean {
        if (!config.stepButtons || compact) {
            return false;
        }
        const mode = config.chartMode;
        if (mode === 'donut' || mode === 'barCurrent' || mode === 'gauge' || mode === 'radar') {
            return false;
        }
        return !config.l?.find(item => item.chartType === 'polar');
    }

    getXLabelHeight(): number {
        const fontSize = parseInt(this.config.x_labels_size as unknown as string, 10) || 12;
        const lines = this.isXLabelHasBreak() ? 2 : 1;

        return Math.round((lines * fontSize * 4) / 3) + 8;
    }

    /**
     * Apply the configured X-label offset to a date. It only moves the labels of the X-axis and the
     * header of the tooltip, the values themselves keep their place.
     */
    applyXLabelShift(date: Date): Date {
        if (this.config.xLabelShift) {
            if (this.config.xLabelShiftMonth) {
                date.setMonth(date.getMonth() + (this.config.xLabelShift as number));
            } else if (this.config.xLabelShiftYear) {
                date.setFullYear(date.getFullYear() + (this.config.xLabelShift as number));
            } else {
                date.setSeconds(date.getSeconds() + (this.config.xLabelShift as number));
            }
        }
        return date;
    }

    xFormatter(value: string | number | Date, _index: number, isTop?: boolean): string {
        // The categories are names of lines and not time stamps, and a name may start with a "b" too
        if (this.isBarPerLine()) {
            return value as string;
        }
        if (typeof value === 'string' && value.startsWith('b')) {
            const _date = new Date(parseInt(value.substring(1), 10));
            this.applyXLabelShift(_date);

            if (this.config.timeFormat) {
                // Replace the tag only after formatting: moment drops a `\n` from the format string,
                // as its token regex ends with `.`, which does not match a line break
                return this.moment(_date).format(this.config.timeFormat).replace(BR_TAG, '\n');
            }

            if (this.config.aggregateBar === 60) {
                return `${_date.getDate()}. ${_date.getHours().toString().padStart(2, '0')}:00`;
            }
            if (this.config.aggregateBar === 15) {
                return `${_date.getHours().toString().padStart(2, '0')}:${_date.getMinutes().toString().padStart(2, '0')}`;
            }
            if (this.config.aggregateBar === 1440 || this.config.aggregateBar === 10080) {
                // A week bar carries the date of its Monday
                return `${_date.getDate()}.${_date.getMonth() + 1}`;
            }
            if (this.config.aggregateBar === 43200) {
                // The category is the first day of the month, so no correction of the date is required
                return `${_date.getMonth() + 1}.${_date.getFullYear()}`;
            }
            // A free interval: whole days carry their date, anything shorter the time of the day
            if (this.config.aggregateBar >= 1440) {
                return `${_date.getDate()}.${_date.getMonth() + 1}`;
            }
            return `${padding2(_date.getHours())}:${padding2(_date.getMinutes())}`;
        }
        const date = new Date(value);

        this.applyXLabelShift(date);

        if (this.config.timeFormat) {
            // Replace the tag only after formatting: moment drops a `\n` from the format string,
            // as its token regex ends with `.`, which does not match a line break
            return this.moment(date).format(this.config.timeFormat).replace(BR_TAG, '\n');
        }
        let dateTxt = '';
        const dateInMonth = date.getDate();
        if (this.chart.withSeconds || this.chart.withTime) {
            let showDate = false;
            if (_index < 2 || this.lastFormattedTime === null || value < this.lastFormattedTime) {
                showDate = true;
            } else if (!showDate && new Date(this.lastFormattedTime).getDate() !== dateInMonth) {
                showDate = true;
            }
            if (showDate) {
                if (isTop) {
                    dateTxt = `{a|${dateInMonth.toString().padStart(2, '0')}.${(date.getMonth() + 1).toString().padStart(2, '0')}.}\n`;
                } else {
                    dateTxt = `{b|..}\n{a|${dateInMonth.toString().padStart(2, '0')}.${(date.getMonth() + 1).toString().padStart(2, '0')}.}`;
                }
            }

            this.lastFormattedTime = value;

            if (isTop) {
                if (this.chart.withSeconds) {
                    return `${dateTxt + padding2(date.getHours())}:${padding2(date.getMinutes())}:${padding2(date.getSeconds())}${dateTxt ? '{b|..}' : ''}`;
                }
                if (this.chart.withTime) {
                    return `${dateTxt + padding2(date.getHours())}:${padding2(date.getMinutes())}${dateTxt ? '{b|..}' : ''}`;
                }
            }

            if (this.chart.withSeconds) {
                return `${padding2(date.getHours())}:${padding2(date.getMinutes())}:${padding2(date.getSeconds())}${dateTxt}`;
            }
            if (this.chart.withTime) {
                return `${padding2(date.getHours())}:${padding2(date.getMinutes())}${dateTxt}`;
            }
        }

        return `${padding2(dateInMonth)}.${padding2(date.getMonth() + 1)}\n${date.getFullYear()}`;
    }

    // result.val === null => start and end are null
    // result === null => no start or no end
    getInterpolatedValue(
        seriesIndex: number,
        ts: number,
        type: 'number' | 'boolean' | 'string',
        hoverNoNulls?: boolean,
    ): { exact?: boolean; val: number } {
        // it cannot be bar or polar
        const series: (RegisteredSeriesOption['line'] | RegisteredSeriesOption['scatter'])[] | undefined = this.option
            ?.series as (RegisteredSeriesOption['line'] | RegisteredSeriesOption['scatter'])[];

        const data: EchartsOneValue[] = series[seriesIndex].data as EchartsOneValue[];
        if (!data?.[0] || data[0].value[0] > ts || data[data.length - 1].value[0] < ts) {
            return null;
        }

        for (let k = 0; k < data.length - 1; k++) {
            if (data[k].value[0] === ts) {
                // Calculate
                const dp: { exact?: boolean; val: number } = { val: data[k].value[1] };
                if (data[k].exact === false) {
                    dp.exact = false;
                }
                return dp;
            }
            if (data[k].value[0] < ts && ts < data[k + 1].value[0]) {
                const y1 = data[k].value[1];
                const y2 = data[k + 1].value[1];
                if (y2 === null || y2 === undefined || y1 === null || y1 === undefined) {
                    return hoverNoNulls ? null : { exact: false, val: null };
                }
                // A step chart holds its value between two points, so there is nothing to interpolate:
                // at `ts` the line really carries the value of the step. `steps` draws the step at the
                // end of the interval and shows the previous value there, `stepsStart` at its beginning
                // and shows the next one. That value was measured, so it counts as exact and survives
                // "no interpolation in the tooltip" - without it only the one line that happens to have
                // a value at this time stamp was shown
                const chartType = this.config.l[seriesIndex]?.chartType;
                if (chartType === 'steps' || chartType === 'stepsStart') {
                    const held = chartType === 'steps' ? data[k] : data[k + 1];
                    return { exact: held.exact !== false, val: held.value[1] };
                }

                if (type === 'boolean') {
                    return { exact: false, val: y1 };
                }

                // interpolate
                const diff = data[k + 1].value[0] - data[k].value[0];
                const kk = (data[k + 1].value[0] - ts) / diff;
                return { exact: false, val: (1 - kk) * (y2 - y1) + y1 };
            }
        }

        return hoverNoNulls ? null : { exact: false, val: null };
    }

    renderTooltip(params: CallbackDataParams[]): string {
        const series:
            | (
                  | RegisteredSeriesOption['radar']
                  | RegisteredSeriesOption['line']
                  | RegisteredSeriesOption['scatter']
                  | RegisteredSeriesOption['bar']
              )[]
            | undefined = this.option?.series as (
            | RegisteredSeriesOption['radar']
            | RegisteredSeriesOption['line']
            | RegisteredSeriesOption['scatter']
            | RegisteredSeriesOption['bar']
        )[];

        let ts: number;
        let date: Date;
        // It is line chart and not par or polar. Beside bars a line need not be the first entry.
        const firstWithTime = params.find(param => Array.isArray(param.value));
        if (firstWithTime) {
            ts = (firstWithTime.value as number[])[0];
            date = new Date(ts);
            this.applyXLabelShift(date);
        }

        const hoverNoNulls =
            this.config.hoverNoNulls === true || (this.config.hoverNoNulls as unknown as string) === 'true';

        // Lines with `offsetOverlay` are drawn on the main time range, so their real time is shown per line
        const shiftFormat =
            this.config.timeFormat || (this.chart.withSeconds ? 'L HH:mm:ss' : this.chart.withTime ? 'L HH:mm' : 'L');
        const anyBarOrPolar = this.config.l.find(l => l.chartType === 'bar' || l.chartType === 'polar');
        const barsAndLines = this.hasBarsAndLines();

        let barPolarName: string;
        const rows: TooltipRow[] = series.map((line, seriesIndex: number): TooltipRow => {
            // The sum of a stack is an own series behind all lines. It has no line configuration and
            // its value is always zero, so it would only add an empty row
            if (typeof line.id === 'string' && line.id.startsWith(SUM_SERIES_ID)) {
                return null;
            }
            const lineConfig = this.config.l[seriesIndex];
            const p = params.find(param => param.seriesIndex === seriesIndex);
            if (anyBarOrPolar && (!barsAndLines || lineConfig.chartType === 'bar')) {
                if (!p) {
                    return null;
                }
                let val;
                const afterComma = this.getAfterComma(seriesIndex);
                if (afterComma !== undefined) {
                    const ex = 10 ** afterComma;
                    val = Math.round((p.value as number) * ex) / ex;
                } else {
                    val = p.value;
                }
                barPolarName = p.name;

                // With one bar per line only the line of the hovered bar has a value, all others
                // are `null` and would show up as an empty row
                if (this.isBarPerLine() && (val === null || val === undefined)) {
                    return null;
                }

                return {
                    name: lineConfig.name,
                    seriesIndex,
                    hasValue: val !== null && val !== undefined,
                    html:
                        `<div style="width: 100%; display: inline-flex; justify-content: space-around; color: ${p.color as string}">` +
                        `<div style="display: flex;margin-right: 4px">${lineConfig.name}:</div>` +
                        '<div style="display: flex; flex-grow: 1"></div>' +
                        `<div style="display: flex;"><b>${val as number}</b>${lineConfig.unit || ''}</div>` +
                        '</div>',
                };
            }

            // It is a line and not a bar or polar
            let interpolated: { exact?: boolean; val: number };
            if (p) {
                // @ts-expect-error fix later
                interpolated = { exact: p.data.exact !== undefined ? p.data.exact : true, val: p.value[1] as number };
            }

            // Only bars are under the mouse, so there is no time to interpolate this line at
            if (!p && ts === undefined) {
                return null;
            }

            interpolated = interpolated || this.getInterpolatedValue(seriesIndex, ts, lineConfig.type, hoverNoNulls);
            if (!interpolated) {
                return null;
            }
            if (!interpolated.exact && this.config.hoverNoInterpolate) {
                return null;
            }

            const val =
                interpolated.val === null
                    ? 'null'
                    : this.yFormatter(interpolated.val, seriesIndex, false, !interpolated.exact, true);

            // Show the real time of the values, if the line was moved onto the main time range. Months
            // and years were moved in the calendar, so they have to be undone the same way
            let realDate: string;
            if (lineConfig.offsetShiftMonths) {
                realDate = this.moment(ts).subtract(lineConfig.offsetShiftMonths, 'months').format(shiftFormat);
            } else if (lineConfig.offsetShiftYears) {
                realDate = this.moment(ts).subtract(lineConfig.offsetShiftYears, 'years').format(shiftFormat);
            } else if (lineConfig.offsetShift) {
                realDate = this.moment(new Date(ts - lineConfig.offsetShift)).format(shiftFormat);
            } else if (barsAndLines) {
                // The header names the whole interval of the bar, the value of a line has its own time
                realDate = this.moment(p ? (p.value as number[])[0] : ts).format(this.config.timeFormat || 'L HH:mm');
            }
            const realTime = realDate
                ? `<div style="display: flex; margin-right: 4px; opacity: 0.7; font-style: italic">${realDate}</div>`
                : '';

            return {
                name: line.name as string,
                seriesIndex,
                hasValue: interpolated.val !== null,
                lineValue: interpolated.val,
                html:
                    `<div style="width: 100%; display: inline-flex; justify-content: space-around; color: ${line.itemStyle?.color as string}">` +
                    `<div style="display: flex;margin-right: 4px">${line.name}:</div>` +
                    `<div style="display: flex; flex-grow: 1"></div>${realTime}` +
                    `<div style="display: flex;">${interpolated.exact ? '' : 'i '}<b>${val}</b>${interpolated.val !== null ? lineConfig.unit : ''}</div>` +
                    '</div>',
            };
        });

        const values = ChartOption.mergeTooltipRowsByName(this.keepNearestLine(rows));

        // Beside bars the mouse can stand where only lines deliver a value, then there is no interval to name
        if (anyBarOrPolar && (!barsAndLines || barPolarName)) {
            // The category is the name of the line and not a time stamp
            if (this.isBarPerLine()) {
                return `<b>${barPolarName || ''}</b><br/>${values.join('<br/>')}`;
            }
            // A bar stands for a whole interval, so the time below a day is always 00:00 and left out
            const format =
                this.config.timeFormat ||
                (this.config.aggregateBar === 43200
                    ? 'MMMM YYYY'
                    : this.config.aggregateBar >= 1440
                      ? 'dd, L'
                      : 'dd, L HH:mm');
            // The header has to show the same date as the label of the X-axis right below it
            const _date = this.applyXLabelShift(new Date(parseInt(barPolarName.substring(1), 10)));
            return `<b>${this.moment(_date).format(format)}</b><br/>${values.join('<br/>')}`;
        }
        // `L` is the date format of the language of the user. The time stays at 24 hours, as the labels
        // of the X-axis right below the tooltip are 24 hours too. Milliseconds only if one can see them.
        const format = this.config.timeFormat || (this.chart.diff < 60000 ? 'dd, L HH:mm:ss.SSS' : 'dd, L HH:mm:ss');
        return `<b>${this.moment(date).format(format)}</b><br/>${values.join('<br/>')}`;
    }

    /**
     * With many lines the tooltip gets higher than the chart and nobody can see which line is meant, so
     * on request only the line nearest to the mouse stays. All lines have a value at the time of the
     * tooltip, so only their height decides. Bars have no height to compare and always stay.
     *
     * @param rows one entry per series, `null` if the series has nothing to show
     */
    keepNearestLine(rows: TooltipRow[]): TooltipRow[] {
        const pointerY = this.config.hoverNearest ? this.hoverHelper?.getPointerY() : null;
        if (pointerY === null || pointerY === undefined) {
            return rows;
        }

        const series = this.option.series as RegisteredSeriesOption['line'][];
        const distances = rows.map((row): number | null => {
            if (!row || row.lineValue === undefined || row.lineValue === null) {
                return null;
            }
            if (!this.hoverHelper.isSeriesVisible(row.seriesIndex)) {
                return null;
            }
            const y = this.hoverHelper.valueToPixel(series[row.seriesIndex].yAxisIndex, row.lineValue);
            return Number.isFinite(y) ? Math.abs(y - pointerY) : null;
        });
        const nearest = Math.min(...distances.filter(distance => distance !== null));

        return rows.filter(
            (row, i) =>
                row &&
                (row.lineValue === undefined ||
                    (distances[i] !== null && distances[i] <= nearest + NEAREST_LINE_TOLERANCE)),
        );
    }

    /**
     * Several lines may carry the same name to appear as a single entry in the legend (e.g. charging and
     * discharging of a battery). Such lines get one row in the tooltip too: the first one that really has
     * a value at this point, as normally only one of them is defined at a time.
     *
     * @param rows one entry per series, `null` if the series has nothing to show
     */
    static mergeTooltipRowsByName(rows: TooltipRow[]): string[] {
        const byName: Record<string, TooltipRow> = {};
        const order: string[] = [];

        for (const row of rows) {
            if (!row?.html) {
                continue;
            }
            // Lines without a name are never merged
            const key = row.name ? `n${row.name}` : `i${row.seriesIndex}`;
            if (!byName[key]) {
                byName[key] = row;
                order.push(key);
            } else if (!byName[key].hasValue && row.hasValue) {
                byName[key] = row;
            }
        }

        return order.map(key => byName[key].html);
    }

    getLegend(actualValues: number[]): LegendComponentOption {
        if (!this.config.legend || this.config.legend === 'dialog') {
            return undefined;
        }
        const legend: LegendComponentOption = {
            // Lines with `hideInLegend` are drawn, but get no entry. echarts shows every series that is
            // not in `data`, so nothing else has to be done for them
            data: this.config.l.filter(oneLine => !oneLine.hideInLegend).map(oneLine => oneLine.name),
            show: true,
            // "n" and "s" stand outside the chart, centered in the band that `reserveOutsideBands` took
            left:
                this.config.legend === 'n' || this.config.legend === 's'
                    ? 'center'
                    : this.config.legend === 'nw' || this.config.legend === 'sw'
                      ? this.chart.padLeft + 1
                      : undefined,
            right: this.config.legend === 'ne' || this.config.legend === 'se' ? this.chart.padRight + 1 : undefined,
            top:
                this.config.legend === 'n'
                    ? this.chart.outsideLegendTop
                    : this.config.legend === 'nw' || this.config.legend === 'ne'
                      ? this.chart.padTop + 2
                      : undefined,
            bottom:
                this.config.legend === 's'
                    ? this.chart.outsideLegendBottom
                    : this.config.legend === 'sw' || this.config.legend === 'se'
                      ? this.chart.padBottom + 2
                      : undefined,
            backgroundColor: this.config.legBg || undefined,
            height: this.config.legendHeight || undefined,
            formatter: (name /* , arg */) => {
                if (this.config.legActual && actualValues) {
                    for (let i = 0; i < this.config.l.length; i++) {
                        if (this.config.l[i].name === name) {
                            return `${name} [${this.yFormatter(actualValues[i], i, true, true, true)}]`;
                        }
                    }
                }
                return name;
            },
            textStyle: {
                color: this.config.legColor || (this.themeType === 'light' ? '#000' : '#FFF'),
                fontSize: this.config.legFontSize,
            },
            orient: this.config.legendDirection || 'horizontal',
            selected: {},
            // echarts draws the legend at z 4 and the marks at z 5, so the marks would cover the legend
            z: 10,
        };

        // if (legend.height) {
        //     legend.height = legend.height + 'px';
        // }

        this.config.l.forEach(oneLine => {
            if (!oneLine.hideInLegend) {
                legend.selected[oneLine.name] = oneLine.hide !== true;
            }
        });

        return legend;
    }

    /** Where the title stands: outside over the chart, outside under it, or somewhere inside */
    getTitleSide(): 'top' | 'bottom' | undefined {
        if (!this.config?.title) {
            return undefined;
        }
        const pos = this.config.titlePos || '';
        if (pos.includes('top:-5')) {
            return 'top';
        }
        return pos.includes('bottom:-5') ? 'bottom' : undefined;
    }

    /**
     * The title and the legend can stand outside the chart instead of over it. echarts draws both of
     * them onto the whole canvas and knows nothing about the grid, so the grid has to give up a band at
     * its top or at its bottom, and both share that band if both stand on the same side. It must run
     * after all the measuring of the axes, because it works on the finished grid.
     */
    reserveOutsideBands(option: EChartsOption): void {
        this.chart.outsideTitleTop = undefined;
        this.chart.outsideTitleBottom = undefined;
        this.chart.outsideLegendTop = undefined;
        this.chart.outsideLegendBottom = undefined;

        const grid = option.grid as GridOption;
        // A radar chart has no grid, there is nothing to take the place from
        if (!grid) {
            return;
        }

        const titleSide = this.getTitleSide();
        const legendSide = this.config.legend === 'n' ? 'top' : this.config.legend === 's' ? 'bottom' : undefined;
        if (!titleSide && !legendSide) {
            return;
        }

        const titleHeight = (parseInt(this.config.titleSize as unknown as string, 10) || 20) + 8;
        // echarts draws a legend entry 14 px high; a bigger font needs more, and the user may set the
        // height himself, e.g. when the entries wrap into several rows
        const legendHeight =
            parseInt(this.config.legendHeight as unknown as string, 10) ||
            Math.max(parseInt(this.config.legFontSize as unknown as string, 10) || 12, 14) + 10;

        // The title stands outermost, the legend between it and the chart
        let top = 0;
        if (titleSide === 'top') {
            this.chart.outsideTitleTop = top + 2;
            top += titleHeight;
        }
        if (legendSide === 'top') {
            this.chart.outsideLegendTop = top + 2;
            top += legendHeight;
        }

        let bottom = 0;
        if (legendSide === 'bottom') {
            this.chart.outsideLegendBottom = bottom + 2;
            bottom += legendHeight;
        }
        if (titleSide === 'bottom') {
            this.chart.outsideTitleBottom = bottom + 2;
            bottom += titleHeight;
        }

        grid.top = ((grid.top as number) || 0) + top;
        grid.bottom = ((grid.bottom as number) || 0) + bottom;
        // The inside positions of the title and of the legend hang on these two
        this.chart.padTop = grid.top;
        this.chart.padBottom = grid.bottom;
    }

    getTitle(): TitleOption {
        if (!this.config || !this.config.title) {
            return undefined;
        }
        const titlePos: { top?: number; left?: number; bottom?: number; right?: number } = {};
        (this.config.titlePos || 'top:35;left:65').split(';').forEach(a => {
            const parts = a.split(':');
            (titlePos as Record<string, number>)[parts[0].trim()] = parseInt(parts[1].trim(), 10);
        });

        const textStyle = {
            fontSize: this.config.titleSize ? parseInt(this.config.titleSize as unknown as string, 10) : 20,
            color: this.config.titleColor || (this.themeType === 'light' ? '#000' : '#FFF'),
        };
        // Only for the outside positions. The inside ones keep the rule they always had
        const outsideAlign = titlePos.left === 50 ? 'center' : titlePos.right === 5 ? 'right' : 'left';

        // Outside: the title sits in the band that `reserveOutsideBands` took from the grid. It is
        // aligned to the whole canvas and not to the axes, so it stands over the chart and not over
        // the plotting area alone
        const side = this.getTitleSide();
        if (side) {
            return {
                text: this.config.title,
                textStyle,
                textVerticalAlign: 'top',
                textAlign: outsideAlign,
                top: side === 'top' ? this.chart.outsideTitleTop : undefined,
                bottom: side === 'bottom' ? this.chart.outsideTitleBottom : undefined,
                left: outsideAlign === 'center' ? '50%' : outsideAlign === 'left' ? this.chart.padLeft : undefined,
                right: outsideAlign === 'right' ? this.chart.padRight : undefined,
            };
        }

        return {
            text: this.config.title,
            textStyle,
            textVerticalAlign: titlePos.bottom ? 'bottom' : 'top',
            textAlign: titlePos.left === 50 ? 'center' : titlePos.right === -5 ? 'right' : 'left',
            top: titlePos.top === 35 ? 5 + this.chart.padTop : titlePos.top === 50 ? '50%' : undefined,
            left: titlePos.left === 50 ? '50%' : titlePos.left === 65 ? this.chart.padLeft : undefined,
            bottom: titlePos.bottom
                ? titlePos.bottom > 0
                    ? titlePos.bottom + this.chart.padBottom - 15
                    : titlePos.bottom
                : undefined,
            right: titlePos.right === 5 ? this.chart.padRight : undefined,
        };
    }

    /**
     * A mark line or a mark area is placed on the value axis. That is the Y-axis for standing bars, but
     * the X-axis for lying ones, so the markings have to move with the axes.
     */
    static swapMarkAxis(
        series: (RegisteredSeriesOption['bar'] | RegisteredSeriesOption['line'])[],
        options: EChartsOption,
    ): void {
        series.forEach(ser => {
            ser.markLine?.data?.forEach((mark: Record<string, unknown>) => {
                if (mark.yAxis !== undefined) {
                    mark.xAxis = mark.yAxis;
                    delete mark.yAxis;
                }
            });
            (ser.markArea?.data as unknown as Record<string, unknown>[][])?.forEach(area =>
                area.forEach(mark => {
                    if (mark.yAxis !== undefined) {
                        mark.xAxis = mark.yAxis;
                        delete mark.yAxis;
                    }
                }),
            );
        });

        // `getMarkings` may widen the value axis so a marking outside of the data stays visible
        const valueAxis = (options.yAxis as YAXisOption[])[0];
        const min = valueAxis?.min;
        const max = valueAxis?.max;
        if (min !== undefined) {
            (options.xAxis as XAXisOption[])[0].min = min;
            delete valueAxis.min;
        }
        if (max !== undefined) {
            (options.xAxis as XAXisOption[])[0].max = max;
            delete valueAxis.max;
        }
    }

    /**
     * Turn the time chart into a list of data points: one bar per line, the names on the category axis.
     *
     * Every line keeps its own series, so the legend, the tooltip, the colors and the switching of the
     * lines work exactly as before. A series carries its value only at its own position and `null`
     * everywhere else; stacking them lets every bar use the full width of its category instead of a
     * narrow slot beside the empty ones.
     */
    buildBarPerLine(option: EChartsOption): void {
        const names: string[] = this.config.l.map(oneLine => oneLine.name);
        const barSeries = option.series as RegisteredSeriesOption['bar'][];

        barSeries.forEach((ser, chartIndex) => {
            const last = ChartOption.getLastValue(ser.data);
            // A bar holds the plain value, a line holds `{ value: [time, value] }`
            const value: number =
                last && typeof last === 'object' && Array.isArray((last as EchartsOneValue).value)
                    ? (last as EchartsOneValue).value[1]
                    : (last as number);

            // Whatever the line was configured as, here it is one bar out of the list
            ser.type = 'bar';
            ser.stack = 'total';
            // All the bars stand side by side on the one common value axis that is built below
            ser.yAxisIndex = 0;
            ser.data = names.map((_name, i) => (i === chartIndex ? value : null));
        });

        const axisColor: string | undefined =
            this.config.l[0].xaxe === 'off' ? 'rgba(0,0,0,0)' : this.config.grid_color || undefined;

        const categoryAxis: XAXisOption = {
            type: 'category',
            data: names,
            splitLine: {
                show: !this.config.grid_hideX,
                lineStyle: { color: axisColor, type: 'dashed' },
            },
            axisLabel: {
                show: !this.compact,
                fontSize: parseInt(this.config.x_labels_size as unknown as string, 10) || 12,
                color: this.config.l[0].xaxe === 'off' ? 'rgba(0,0,0,0)' : this.config.x_labels_color || undefined,
            },
            axisTick: {
                alignWithLabel: true,
                lineStyle: this.config.x_ticks_color ? { color: this.config.x_ticks_color } : undefined,
            },
        };

        // Take the axis of the first line that really has one, so its min/max, its ticks and its
        // formatting (unit, decimals, states) are used for the single common value axis
        const valueAxis: YAXisOption = (option.yAxis as YAXisOption[]).find(axis => axis.type) || { type: 'value' };

        // The bars are built standing, so that `getMarkings` finds the value axis where it expects it
        option.xAxis = [categoryAxis];
        option.yAxis = [valueAxis];

        this.getMarkings(option);

        if (this.config.barHorizontal) {
            ChartOption.swapMarkAxis(barSeries, option);
            // "left"/"right" of a Y-axis is no valid position for an X-axis
            delete valueAxis.position;
            // echarts separates the two axis types by a `mainType`, so the swap needs the detour
            const asXAxis = valueAxis as unknown as XAXisOption;
            const asYAxis = categoryAxis as unknown as YAXisOption;
            option.xAxis = [asXAxis];
            option.yAxis = [asYAxis];
        }

        // The labels are names of any length, so echarts is asked to keep the place for them itself
        // instead of the estimation that the time axis uses
        const grid = option.grid as GridOption;
        grid.containLabel = true;
        grid.left = 10;
        grid.right = this.hasRightToolbar() ? 30 : 10;
        grid.top = 8;
        grid.bottom = this.compact ? 4 : 8;

        this.chart.padLeft = grid.left;
        this.chart.padRight = grid.right;
        this.chart.padTop = grid.top;
        this.chart.padBottom = grid.bottom;
    }

    /**
     * The whole chart as one ring: every line is one slice with its current value.
     *
     * A donut has neither axes nor a grid, so everything the time chart built for them is thrown away.
     * The values do not come out of the series either - a line of a donut never reads the history -
     * but out of `actualValues`, which `ChartModel` holds up to date with a subscription.
     */
    buildDonut(option: EChartsOption, actualValues: number[]): void {
        const hole = Math.max(0, Math.min(95, this.config.donutHole === undefined ? 50 : this.config.donutHole));
        const labels = this.config.donutLabels === undefined ? 'namePercent' : this.config.donutLabels;
        const outside = !!this.config.donutLabelsOutside;

        // A slice carries the index of its line, so the formatter finds the unit and the states of it
        // again after the slices were sorted
        const data: { name: string; value: number; lineIndex: number; itemStyle: { color?: string } }[] =
            this.config.l.map((oneLine, index) => {
                const raw = actualValues?.[index];
                const value = typeof raw === 'number' ? raw : parseFloat(raw);

                return {
                    name: oneLine.name || oneLine.id,
                    // A state that is not readable yet must not tear a hole into the ring
                    value: isFinite(value) ? value : 0,
                    lineIndex: index,
                    itemStyle: { color: this.chart.seriesColors?.[index] || oneLine.color },
                };
            });

        if (this.config.donutSort === 'desc') {
            data.sort((a, b) => b.value - a.value);
        } else if (this.config.donutSort === 'asc') {
            data.sort((a, b) => a.value - b.value);
        }

        const lineIndexOf = (params: CallbackDataParams): number =>
            (params.data as { lineIndex?: number })?.lineIndex ?? 0;

        const fontSize = parseInt(this.config.barFontSize as unknown as string, 10) || 12;
        const fontColor = this.config.barFontColor || (this.themeType === 'light' ? '#000' : '#FFF');

        let formatter: ((params: CallbackDataParams) => string) | undefined;
        switch (labels) {
            case 'name':
                formatter = (params): string => params.name;
                break;
            case 'value':
                formatter = (params): string => this.yFormatter(params.value as number, lineIndexOf(params), true);
                break;
            case 'percent':
                formatter = (params): string => `${params.percent} %`;
                break;
            case 'nameValue':
                formatter = (params): string =>
                    `${params.name}: ${this.yFormatter(params.value as number, lineIndexOf(params), true)}`;
                break;
            case 'namePercent':
                formatter = (params): string => `${params.name}: ${params.percent} %`;
                break;
            default:
                formatter = undefined;
        }

        option.series = [
            {
                type: 'pie',
                radius: [`${hole}%`, '75%'],
                center: ['50%', '50%'],
                avoidLabelOverlap: true,
                // The user put the lines in an order, and `donutSort` is the only thing that changes it
                data,
                label: {
                    show: !!formatter,
                    position: outside ? 'outside' : 'inside',
                    formatter,
                    fontSize,
                    color: outside ? fontColor : undefined,
                },
                labelLine: { show: !!formatter && outside },
                emphasis: { focus: 'self' },
            },
        ];

        // The sum in the hole: only useful with a hole, and only with one unit for all of the lines
        const center = this.config.donutCenter;
        if (center === 'text' || (center === 'sum' && hole > 20)) {
            // Adding floats leaves a tail of noise behind (0.1 + 0.2), and the sum is a number the
            // user reads, not one the chart calculates with
            const sum = Math.round(data.reduce((total, item) => total + item.value, 0) * 1000) / 1000;
            option.graphic = {
                type: 'text',
                left: 'center',
                top: 'middle',
                silent: true,
                style: {
                    text: center === 'text' ? this.config.donutCenterText || '' : this.yFormatter(sum, 0, true),
                    fill: fontColor,
                    fontSize: fontSize + 6,
                    fontWeight: 'bold',
                    align: 'center',
                },
            };
        }

        // A pie hovers its slice and not a column of the axis
        option.tooltip = {
            ...(option.tooltip as TooltipComponentOption),
            trigger: 'item',
            axisPointer: undefined,
            formatter: (params: CallbackDataParams): string =>
                `${params.marker as string}${params.name}: ${this.yFormatter(
                    params.value as number,
                    lineIndexOf(params),
                    true,
                )} (${params.percent} %)`,
        };

        // A ring of current values has nothing to animate, and the expansion animation was seen
        // standing still when the chart is drawn inside another app - the radar takeover below
        // switches it off for the same reason
        option.animation = false;

        delete option.xAxis;
        delete option.yAxis;
        delete option.grid;
        delete option.visualMap;
        delete option.axisPointer;
    }

    /**
     * The whole chart as a gauge: one value per line, on a scale instead of on a time axis.
     *
     * Two shapes, both a single echarts gauge with one entry per line - echarts lays the entries out
     * on its own, and every one of them carries its own name and its own value badge:
     *  - `circles` bends the scale into a full circle and stacks a ring per line, the names and the
     *    values standing under each other in the middle.
     *  - `gauge` keeps the open scale and gives every line a pointer, with the names and the values
     *    in a row underneath.
     *
     * Like the donut it never reads the history - the values come out of `actualValues`.
     */
    buildGauge(option: EChartsOption, actualValues: number[]): void {
        const circles = this.config.gaugeShape !== 'gauge';
        const fontSize = parseInt(this.config.barFontSize as unknown as string, 10) || 14;
        const fontColor = this.config.barFontColor || (this.themeType === 'light' ? '#000' : '#FFF');
        // The track the rings and the pointers run on
        const trackColor = this.themeType === 'light' ? '#E5E7EB' : '#3A4252';
        const count = this.config.l.length;

        const values = this.config.l.map((_oneLine, index) => {
            const raw = actualValues?.[index];
            const value = typeof raw === 'number' ? raw : parseFloat(raw);
            return isFinite(value) ? value : 0;
        });

        // echarts draws the value on a badge of a fixed width, so the longest of them decides how
        // wide that badge has to be and how much room a line needs in the row under the scale
        const longest = values.reduce(
            (max, value, index) => Math.max(max, this.yFormatter(value, index, true).length),
            0,
        );
        const badgeWidth = Math.max(40, Math.round(longest * fontSize * 0.62) + 12);
        // echarts pads the badge around the given width, so the gap has to account for that too
        const slot = badgeWidth + 36;
        // The name and the badge of a line stand under each other in the middle of the rings. Both
        // are of a size given in pixels, so the rows are measured in pixels as well - a share of the
        // radius would let the name lie on the badge as soon as the chart is drawn big
        const badgeHeight = fontSize + 18;
        const row = badgeHeight + fontSize + 24;

        // A line brings its own "Max" (and "Min") - the radar reads it as the end of its axis, and
        // the gauge does the same. Only where a line says nothing do the ends of the whole gauge
        // count, and where those are empty too the values themselves: nobody knows up front how big
        // a state gets, and a scale standing at 0..100 leaves every pointer at the stop
        const gaugeMin = toNumber(this.config.gaugeMin);
        const gaugeMax = toNumber(this.config.gaugeMax);
        const autoMin = Math.min(0, ...values.map(value => niceScale(value)));
        const autoMax = Math.max(1, ...values.map(value => niceScale(value)));

        const scales = this.config.l.map(oneLine => ({
            min: toNumber(oneLine.min) ?? (gaugeMin === undefined ? autoMin : gaugeMin),
            max: toNumber(oneLine.max) ?? (gaugeMax === undefined ? autoMax : gaugeMax),
        }));

        // One dial carries all the lines, so as long as they end at the same place the real values
        // are drawn on it. Where they do not, every line is drawn as how full it is and the scale
        // counts percent - the badges keep showing what the states really say
        const shared = scales.every(scale => scale.min === scales[0].min && scale.max === scales[0].max);
        const min = shared ? scales[0].min : 0;
        const max = shared ? scales[0].max : 100;

        const data = this.config.l.map((oneLine, index) => {
            // The entries share the middle, so every one of them gets its own place there: under
            // each other for the circles, side by side under the scale for the gauge
            const step = index - (count - 1) / 2;
            const span = scales[index].max - scales[index].min;

            return {
                value: shared ? values[index] : span ? ((values[index] - scales[index].min) / span) * 100 : 0,
                name: oneLine.name || oneLine.id,
                itemStyle: { color: this.chart.seriesColors?.[index] || oneLine.color },
                title: {
                    offsetCenter: circles ? [0, step * row - badgeHeight / 2 - fontSize / 2 - 8] : [step * slot, '80%'],
                    width: circles ? undefined : slot - 6,
                    overflow: circles ? undefined : ('truncate' as const),
                },
                detail: {
                    offsetCenter: circles ? [0, step * row] : [step * slot, '97%'],
                    formatter: (val: number): string => this.yFormatter(shared ? val : values[index], index, true),
                },
            };
        });

        option.series = [
            {
                type: 'gauge',
                min,
                max,
                ...(circles
                    ? {
                          startAngle: 90,
                          endAngle: -270,
                          pointer: { show: false },
                          progress: {
                              show: true,
                              overlap: false,
                              roundCap: true,
                              clip: false,
                              itemStyle: { borderWidth: 1, borderColor: trackColor },
                          },
                          axisLine: {
                              lineStyle: {
                                  width: Math.max(5, Math.min(60, this.config.gaugeThickness || 40)),
                                  color: [[1, trackColor]],
                              },
                          },
                          splitLine: { show: false },
                          axisTick: { show: false },
                          axisLabel: { show: false },
                          detail: {
                              width: badgeWidth,
                              height: fontSize,
                              fontSize,
                              color: 'inherit',
                              borderColor: 'inherit',
                              borderRadius: 20,
                              borderWidth: 1,
                          },
                      }
                    : {
                          anchor: {
                              show: true,
                              showAbove: true,
                              size: 18,
                              itemStyle: { color: '#FAC858' },
                          },
                          pointer: {
                              icon: GAUGE_POINTER,
                              width: 8,
                              length: '80%',
                              offsetCenter: [0, '8%'],
                          },
                          progress: { show: true, overlap: true, roundCap: true },
                          axisLine: { roundCap: true, lineStyle: { color: [[1, trackColor]] } },
                          axisLabel: { color: fontColor, distance: 20, formatter: shared ? undefined : '{value}%' },
                          axisTick: { lineStyle: { color: trackColor } },
                          splitLine: { lineStyle: { color: trackColor } },
                          detail: {
                              width: badgeWidth,
                              height: fontSize,
                              fontSize,
                              color: '#fff',
                              backgroundColor: 'inherit',
                              borderRadius: 3,
                          },
                      }),
                title: { fontSize, color: fontColor },
                data,
            },
        ];

        // A gauge has nothing to animate that the user would want to watch, and the expansion
        // animation was seen standing still when the chart is drawn inside another app
        option.animation = false;
        option.tooltip = undefined;

        delete option.graphic;
        delete option.xAxis;
        delete option.yAxis;
        delete option.grid;
        delete option.visualMap;
        delete option.axisPointer;
    }

    getOption(
        data: BarAndLineSeries[],
        config: ChartConfigMore,
        actualValues: number[],
        categories: number[],
    ): EChartsOption {
        if (config) {
            this.config = JSON.parse(JSON.stringify(config));
        }
        this.config = ChartOption.applyThemeColors(this.config, this.themeType);
        const useCanvas = this.isTouch && this.config.zoom;

        let theme = this.config.theme;
        if (!theme || theme === 'default') {
            theme = this.themeType === 'light' ? 'roma' : 'dark-bold';
        }

        this.debug = this.config?.debug;

        if (this.debug) {
            console.log(`[ChartView ] [${new Date().toISOString()}] ${JSON.stringify(this.config, null, 2)}`);
        }

        const series: (
            | RegisteredSeriesOption['radar']
            | RegisteredSeriesOption['line']
            | RegisteredSeriesOption['scatter']
            | RegisteredSeriesOption['bar']
        )[] = this.getSeries(data, theme);

        if (this.config.start) {
            const end = parseInt(this.config.end as string, 10);
            if (this.chart.xMax < end) {
                this.chart.xMax = end;
            }
            const start = parseInt(this.config.start as string, 10);
            if (this.chart.xMin > start) {
                this.chart.xMin = start;
            }
        }

        this.chart.diff = this.chart.xMax - this.chart.xMin;
        this.chart.withTime = this.chart.diff < 3600000 * 24 * 7;
        this.chart.withSeconds = this.chart.diff < 60000 * 30;
        this.config.y_labels_size = parseInt(this.config.y_labels_size as unknown as string, 10) || 12;
        this.config.x_labels_size = parseInt(this.config.x_labels_size as unknown as string, 10) || 12;
        this.config.legFontSize = parseInt(this.config.legFontSize as unknown as string, 10) || 12;

        const yAxis = this.getYAxis();
        const xAxis = this.getXAxis(categories);

        const tooltip: TooltipComponentOption =
            !this.compact && this.config.hoverDetail
                ? {
                      trigger: 'axis',
                      formatter: (params: CallbackDataParams[]) => this.renderTooltip(params),
                  }
                : undefined;

        if (tooltip && this.config.hoverBackground) {
            tooltip.backgroundColor = this.config.hoverBackground;
        }

        const option: EChartsOption = {
            theme,
            backgroundColor: 'transparent',
            animation: !this.config.noAnimation && !this.config.noLoader,
            grid: {
                backgroundColor: this.config.bg_custom || 'transparent',
                show: !!this.config.bg_custom,
                left: 10 + this.getLeftToolbarWidth(),
                top: 8,
                right: this.hasRightToolbar() ? 30 : 0,
                bottom: this.compact ? 4 : this.getXLabelHeight(),
                containLabel: this.config.autoGridPadding,
            },
            tooltip,
            axisPointer:
                this.compact && this.config.hoverDetail
                    ? {
                          animation: true,
                      }
                    : undefined,
            xAxis,
            yAxis,
            visualMap: this.getVisualMap(),
            // @ts-expect-error it is because of markArea.tooltip.position
            series,
            useCanvas,
        };

        this.config.l.forEach((item, chartIndex) => {
            if (item.aggregate === 'current') {
                // It could be only bar or polar
                (option.series as (RegisteredSeriesOption['radar'] | RegisteredSeriesOption['bar'])[])[
                    chartIndex
                ].data = [actualValues[chartIndex]];
            }
        });

        // modify series for "one bar per line"
        if (this.isGauge()) {
            this.buildGauge(option, actualValues);
        } else if (this.isDonut()) {
            this.buildDonut(option, actualValues);
        } else if (this.isBarPerLine()) {
            this.buildBarPerLine(option);
        } else if (this.isRadar()) {
            // modify series for polar
            option.animation = false;
            option.radar = {
                shape: this.config.radarCircle === 'circle' ? 'circle' : undefined,
                indicator: [],
            };
            const radarSeries: RegisteredSeriesOption['radar'][] = [
                {
                    type: 'radar',
                    data: [{ value: [] }],
                    lineStyle: {
                        // @ts-expect-error fix later
                        color: option.series[0].color as string,
                    },
                    // @ts-expect-error fix later
                    label: option.series[0].label as string,
                },
            ];

            // @ts-expect-error fix later
            option.series.forEach((item, chartIndex) => {
                const oneLine = this.config.l[chartIndex];
                const max = oneLine.max ? parseFloat(oneLine.max as unknown as string) || undefined : undefined;
                // The name comes from the line, not from the series: a series of the type `polar` is
                // built without one, so every axis of the radar was labelled "undefined"
                const name = oneLine.name || oneLine.id || '';
                // @ts-expect-error fix later
                option.radar.indicator.push({
                    name: name + (max !== undefined ? ` (max ${this.yFormatter(max, chartIndex, true)})` : ''),
                    max,
                });
                const value = ChartOption.getLastValue(item.data as unknown[]);
                // @ts-expect-error fix later
                radarSeries[0].data[0].value.push(value === null ? 0 : value);
            });
            (option.series as RegisteredSeriesOption['radar'][]) = radarSeries;

            delete option.xAxis;
            delete option.yAxis;
            delete option.grid;
        } else {
            this.getMarkings(option);

            if (!this.compact && !this.config.autoGridPadding) {
                const lineSeries: (
                    RegisteredSeriesOption['line'] | RegisteredSeriesOption['scatter'] | RegisteredSeriesOption['bar']
                )[] = series as (
                    RegisteredSeriesOption['line'] | RegisteredSeriesOption['scatter'] | RegisteredSeriesOption['bar']
                )[];
                // calculate padding: left and right
                let padLeft = 0;
                let padRight = 0;
                let padBottom = 0;
                let padTop = 0;

                lineSeries.forEach((ser, i) => {
                    // The sum of a stack is an own series behind all lines. It has no line configuration,
                    // and the bars that it sums up already reserve the room for their Y-axis
                    if (typeof ser.id === 'string' && ser.id.startsWith(SUM_SERIES_ID)) {
                        return;
                    }
                    let _yAxis = (option.yAxis as YAXisOption[])[ser.yAxisIndex];
                    if (!_yAxis) {
                        // it seems this axis is defined something else
                        const cY = this.config.l[ser.yAxisIndex]
                            ? this.config.l[ser.yAxisIndex].commonYAxis
                            : undefined;
                        if (cY !== undefined) {
                            _yAxis = (option.yAxis as YAXisOption[])[cY];
                        } else if (this.config.l[i].chartType === 'bar') {
                            _yAxis = { min: ser.data[0] as number, max: ser.data[0] as number };
                            for (let s = 1; s < ser.data.length; s++) {
                                if (ser.data[s] === null) {
                                    continue;
                                }
                                if (ser.data[s] < _yAxis.min || _yAxis.min === null) {
                                    _yAxis.min = ser.data[s] as number;
                                }
                                if (ser.data[s] > _yAxis.max || _yAxis.max === null) {
                                    _yAxis.max = ser.data[s] as number;
                                }
                            }
                        } else {
                            console.log(`Cannot find Y axis for line ${i}`);
                            return;
                        }
                    }

                    const minTick = this.yFormatter(_yAxis.min as number, i, true, false, true);
                    const maxTick = this.yFormatter(
                        !_yAxis.min && _yAxis.max === _yAxis.min ? 0.8 : (_yAxis.max as number),
                        i,
                        true,
                        false,
                        true,
                    );

                    if (xAxis[0].position === 'top') {
                        padTop = this.getXLabelHeight();
                    } else if (xAxis[0].position === 'bottom') {
                        padBottom = this.getXLabelHeight();
                    }

                    const position = _yAxis.position;
                    if (_yAxis.axisLabel && _yAxis.axisLabel.color === 'rgba(0,0,0,0)') {
                        return;
                    }
                    const wMin = this.calcTextWidth(minTick, this.config.y_labels_size) + 4;
                    let wMax = this.calcTextWidth(maxTick, this.config.y_labels_size) + 4;

                    // if we have descriptions for every number, so find the longest one and use it as max width
                    // @ts-expect-error fix later
                    if (ser.states) {
                        // get the longest state
                        let wState = '';
                        // @ts-expect-error fix later
                        Object.keys(ser.states).forEach(state => {
                            // @ts-expect-error fix later
                            if (ser.states[state].length > wState.length) {
                                // @ts-expect-error fix later
                                wState = ser.states[state];
                            }
                        });
                        wMax = this.calcTextWidth(wState, this.config.y_labels_size) + 4;
                    }

                    if (position !== 'right') {
                        // Also account for yAxisOffset so shifted axes don't overlap the legend/chart area
                        const axisOffset = parseFloat((_yAxis as any).offset) || 0;
                        if (wMin + axisOffset > padLeft) {
                            padLeft = wMin + axisOffset;
                        }
                        if (wMax + axisOffset > padLeft) {
                            padLeft = wMax + axisOffset;
                        }
                    } else {
                        const axisOffset = parseFloat((_yAxis as any).offset) || 0;
                        if (wMin + axisOffset > padRight) {
                            padRight = wMin + axisOffset;
                        }
                        if (wMax + axisOffset > padRight) {
                            padRight = wMax + axisOffset;
                        }
                    }
                });

                // The labels of a category axis stand centered under their bar, so the first and the
                // last one need half of their width beside the grid. Without that reserve they are cut
                // off at the border of the chart, which the Y-axis measuring above does not notice.
                if (categories?.length && this.config.l.find(oneLine => oneLine.chartType === 'bar')) {
                    const halfLabel = (categoryIndex: number): number => {
                        const label = this.xFormatter(`b${categories[categoryIndex]}`, categoryIndex);
                        // A label may have several lines and may carry the rich-text markers of the axis
                        const widest = label
                            .split('\n')
                            .reduce(
                                (max, line) =>
                                    Math.max(
                                        max,
                                        this.calcTextWidth(
                                            line.replace(/\{[a-z]\|([^}]*)\}/g, '$1'),
                                            this.config.x_labels_size,
                                        ),
                                    ),
                                0,
                            );
                        return Math.ceil(widest / 2);
                    };

                    padLeft = Math.max(padLeft, halfLabel(0));
                    padRight = Math.max(padRight, halfLabel(categories.length - 1));
                }

                (option.grid as GridOption).left = padLeft + 10 + this.getLeftToolbarWidth();
                (option.grid as GridOption).right = padRight + 10 + (this.hasRightToolbar() ? 20 : 0);
                // if xAxis shown, let the place for last value
                if (((option.grid as GridOption).right as number) <= 10 && (padTop || padBottom)) {
                    (option.grid as GridOption).right = 18;
                }
                if (((option.grid as GridOption).left as number) <= 10 && (padTop || padBottom)) {
                    (option.grid as GridOption).left = 18;
                }
                this.chart.padLeft = (option.grid as GridOption).left as number;
                this.chart.padRight = (option.grid as GridOption).right as number;
                if (!padTop) {
                    padTop = 8;
                }
                if (!padBottom) {
                    padBottom = 8;
                }
                (option.grid as GridOption).top = padTop;
                (option.grid as GridOption).bottom = padBottom;
                this.chart.padTop = (option.grid as GridOption).top as number;
                this.chart.padBottom = (option.grid as GridOption).bottom as number;
            }
        }

        // 'nw': 'Top, left',
        // 'ne': 'Top, right',
        // 'sw': 'Bottom, left',
        // 'se': 'Bottom, right',
        // Both are drawn onto the whole canvas, so the grid has to give up their place first
        this.reserveOutsideBands(option);

        option.legend = this.getLegend(actualValues);
        option.title = this.getTitle();

        if (!this.config.grid_color && Array.isArray(option.yAxis)) {
            option.yAxis.forEach(axis => axis.splitLine && delete axis.splitLine.lineStyle);
            (option.xAxis as XAXisOption[]).forEach(axis => axis.splitLine && delete axis.splitLine.lineStyle);
        }

        this.option = option;
        return this.option;
    }
}

export default ChartOption;
