import React from 'react';
import type { EChartsOption, LegendComponentOption } from 'echarts/types/dist/echarts';
import type { ECharts } from 'echarts';
import type EChartsReactCore from 'echarts-for-react';

// echarts ships two rolled-up declaration bundles — `types/dist/echarts.d.ts` and the
// `.d.cts` its package `types` field points at — and each declares its own `ZRenderType`.
// Deriving from `getZr()` keeps us on whichever one `echarts-for-react` resolved, so the
// instance we store and the instance we assign can never be two unrelated types.
type ZRenderInstance = ReturnType<ECharts['getZr']>;

import {
    LinearProgress,
    Menu,
    MenuItem,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    Checkbox,
    FormControl,
    InputLabel,
    List,
    ListItem,
    ListItemButton,
    ListItemIcon,
    ListItemText,
    Select,
    Fab,
    FormControlLabel,
} from '@mui/material';

import {
    FaRedoAlt as IconReset,
    FaDownload as IconSaveImage,
    FaFileExport as IconExportData,
    FaCopy as IconCopy,
    FaBars as IconMenu,
    FaCheck as IconCheck,
    FaCalendarAlt as IconRange,
    FaChevronLeft as IconStepBack,
    FaChevronRight as IconStepForward,
} from 'react-icons/fa';
import { Close as IconClose } from '@mui/icons-material';

import moment from 'moment';
import 'moment/dist/locale/en-gb';
import 'moment/dist/locale/es';
import 'moment/dist/locale/fr';
import 'moment/dist/locale/pl';
import 'moment/dist/locale/pt';
import 'moment/dist/locale/it';
import 'moment/dist/locale/nl';
import 'moment/dist/locale/ru';
import 'moment/dist/locale/zh-cn';
import 'moment/dist/locale/de';
import 'moment/dist/locale/uk';

import { I18n, Utils, withWidth, type ThemeType } from '@iobroker/gui-components';
import type { BarAndLineSeries, SeriesData } from './ChartModel';

import ReactEchartsCore from 'echarts-for-react/lib/core';
import * as echarts from 'echarts/core';
import { LineChart, ScatterChart, BarChart, RadarChart, PieChart, GaugeChart } from 'echarts/charts';
import {
    GridComponent,
    ToolboxComponent,
    TitleComponent,
    LegendComponent,
    DataZoomComponent,
    TimelineComponent,
    MarkLineComponent,
    MarkAreaComponent,
    TooltipComponent,
    VisualMapComponent,
    // The text in the hole of a donut
    GraphicComponent,
} from 'echarts/components';

import { SVGRenderer, CanvasRenderer } from 'echarts/renderers';

import ChartOption, { type ChartHoverHelper, STEP_BUTTON_WIDTH } from './ChartOption';

// Themes
import 'echarts/theme/azul';
import 'echarts/theme/bee-inspired';
import 'echarts/theme/blue';
import 'echarts/theme/infographic';
import 'echarts/theme/vintage';
import 'echarts/theme/dark';
import 'echarts/theme/macarons';
import 'echarts/theme/shine';
import 'echarts/theme/roma';
import 'echarts/theme/royal';
import 'echarts/theme/dark-blue';
import 'echarts/theme/tech-blue';
import 'echarts/theme/red';
import 'echarts/theme/red-velvet';
import 'echarts/theme/green';
import 'echarts/theme/gray';
import 'echarts/theme/dark-bold';
import type { GridOption, RegisteredSeriesOption, XAXisOption, YAXisOption } from 'echarts/types/dist/shared';
import type { EChartsInstance } from 'echarts-for-react';

import type { ChartConfigMore, ChartLineConfigMore, ChartRangeOptions, ChartType } from '../../../src/types';

/** The ranges the selector offers. Keep in sync with the "Range" list of the preset editor. */
const rangeOptions: Record<ChartRangeOptions, string> = {
    10: '10 minutes',
    30: '30 minutes',
    60: '1 hour',
    120: '2 hours',
    180: '3 hours',
    360: '6 hours',
    720: '12 hours',
    1440: '1 day',
    2880: '2 days',
    4320: '3 days',
    10080: '7 days',
    20160: '14 days',
    '1m': '1 month',
    '2m': '2 months',
    '3m': '3 months',
    '6m': '6 months',
    '1y': '1 year',
    '2y': '2 years',
};

echarts.use([
    GridComponent,
    ToolboxComponent,
    TitleComponent,
    LegendComponent,
    DataZoomComponent,
    TimelineComponent,
    MarkLineComponent,
    MarkAreaComponent,
    TooltipComponent,
    // Colors a line by its value, used for lines with two colors
    VisualMapComponent,
    // Axis2D,
    // CartesianGrid,
    GridComponent,

    GraphicComponent,

    LineChart,
    ScatterChart,
    BarChart,
    RadarChart,
    PieChart,
    GaugeChart,

    SVGRenderer,

    CanvasRenderer,
]);

function LineSvg(props: { style?: React.CSSProperties }): React.JSX.Element {
    return (
        <svg
            width="24"
            height="24"
            style={props.style}
        >
            <path
                fill="currentColor"
                d="m12.17582,5.73626c-3.39092,0 -6.13187,2.79989 -6.13187,6.26374s2.74095,6.26374 6.13187,6.26374s6.13187,-2.79989 6.13187,-6.26374s-2.74095,-6.26374 -6.13187,-6.26374"
            />
            <rect
                fill="currentColor"
                height="1.93407"
                width="21.97802"
                y="11.16483"
                x="1.05494"
            />
        </svg>
    );
}

/** Vertical distance between two buttons on the right edge of the chart */
const BUTTON_SLOT = 30;

const styles: Record<string, React.CSSProperties> = {
    chart: {
        maxHeight: '100%',
        maxWidth: '100%',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        position: 'relative',
    },
    saveImageButton: {
        position: 'absolute',
        top: 40,
        right: 5,
        width: 20,
        height: 20,
        zIndex: 2,
        opacity: 0.7,
        cursor: 'pointer',
        // background: '#00000000',
    },
    exportDataButton: {
        position: 'absolute',
        top: 70,
        right: 5,
        width: 20,
        height: 20,
        zIndex: 2,
        opacity: 0.7,
        cursor: 'pointer',
        // background: '#00000000',
    },
    rangeButton: {
        position: 'absolute',
        right: 5,
        width: 20,
        height: 20,
        zIndex: 2,
        opacity: 0.7,
        cursor: 'pointer',
    },
    stepButton: {
        position: 'absolute',
        width: STEP_BUTTON_WIDTH,
        height: STEP_BUTTON_WIDTH,
        zIndex: 2,
        opacity: 0.7,
        cursor: 'pointer',
    },
    copyButton: {
        position: 'absolute',
        top: 100,
        right: 5,
        width: 20,
        height: 20,
        zIndex: 2,
        opacity: 0.7,
        cursor: 'pointer',
        // background: '#00000000',
    },
    resetButton: {
        position: 'absolute',
        top: 10,
        right: 25,
        zIndex: 2,
        // background: '#00000000',
    },
    legendButton: {
        position: 'absolute',
        top: 10,
        left: 30,
        zIndex: 2,
    },
    lineCheckbox: {
        minWidth: 0,
    },
    lineId: {
        opacity: 0.7,
        fontStyle: 'italic',
        fontSize: 'smaller',
    },
};

/**
 * The buttons floating above the chart. They used to be round, elevated FABs at 70% opacity;
 * the admin 8 draws such overlays as flat, outlined surfaces on `paper` instead.
 */
const overlayButtonSx: Record<string, any> = {
    backgroundColor: 'background.paper',
    color: 'text.secondary',
    border: '1px solid',
    borderColor: 'divider',
    borderRadius: '8px',
    boxShadow: 1,
    '&:hover': {
        backgroundColor: 'action.hover',
        color: 'primary.main',
    },
};

let canvasCalcTextWidth: HTMLCanvasElement | null = null;

function calcTextWidth(text: string, fontSize: number, fontFamily?: string): number {
    // canvas for better performance
    const canvas = canvasCalcTextWidth || (canvasCalcTextWidth = document.createElement('canvas'));
    const context = canvas.getContext('2d');
    context.font = `${fontSize || 12}px ${fontFamily || 'Microsoft YaHei'}`;
    const metrics = context.measureText(text);
    return Math.ceil(metrics.width);
}

interface ChartViewProps {
    themeType: ThemeType;
    compact?: boolean;
    config: ChartConfigMore;

    data: BarAndLineSeries[];
    actualValues: number[];
    onRangeChange: (settings?: { stopLive?: boolean; start?: number; end?: number }) => void;
    onRangeSelectorChange: (range: ChartRangeOptions) => void;
    /** Moves the time range by its length, see `ChartModel.stepRange`. Without it, the chart has no arrows. */
    onRangeStep?: (direction: -1 | 1) => boolean;
    categories: number[]; // for bar and pie charts
    exportData: (from: number, to: number, excludes?: string[]) => Promise<{ [objectId: string]: SeriesData[] }>;
}

interface ChartViewState {
    chartHeight: number | null;
    chartWidth: number | null;
    excluded: string[];
    timeFormat: string;
    headerFormat: 'id' | 'name' | 'both';
    data: BarAndLineSeries[] | null;
    exporting: boolean;
    showExportDataDialog: boolean;
    showLegendDialog: boolean;
    rangeMenuAnchorEl: Element | null;
}

class ChartView extends React.Component<ChartViewProps, ChartViewState> {
    private readonly divRef: React.RefObject<HTMLDivElement>;
    private echartsReact: EChartsReactCore | null = null;
    private readonly divResetButton: React.RefObject<HTMLButtonElement>;
    private selected: { [name: string]: boolean } | null = null;
    /** What the chart was built OF the last time - see `getShape` */
    private lastShape: string;
    private chartOption: ChartOption;
    private pointerY: number | null = null;
    private pointerDom: HTMLElement | null = null;
    private resetZoomAndTiltTimer: ReturnType<typeof setTimeout> | null = null;
    private timerResize: ReturnType<typeof setTimeout> | null = null;
    private updatePropertiesTimeout: ReturnType<typeof setTimeout> | null = null;
    private updateLegendTimeout: ReturnType<typeof setTimeout> | null = null;
    private updateDataTimer: ReturnType<typeof setTimeout> | null = null;
    private debug = false;
    // If actually mouse pressed down
    private mouseDown = false;
    private option: EChartsOption | null = null;
    private zr: ZRenderInstance | null = null;
    private zrMousemove = false;
    private zrIobInstalled = false;

    constructor(props: ChartViewProps) {
        super(props);

        // Initialize excluded with lines that have hide=true ("show only in legend")
        const initialExcluded: string[] =
            props.config?.l
                ?.filter((line: ChartLineConfigMore) => line.hide === true)
                .map((line: ChartLineConfigMore) => line.id) || [];

        this.state = {
            chartHeight: null,
            chartWidth: null,
            excluded: initialExcluded,
            timeFormat: window.localStorage.getItem('Chart.timeFormat') || 'locale',
            headerFormat: ChartView.readHeaderFormat(),
            data: null,
            exporting: false,
            showExportDataDialog: false,
            showLegendDialog: false,
            rangeMenuAnchorEl: null,
        };

        this.divRef = React.createRef();
        this.divResetButton = React.createRef();

        moment.locale(I18n.getLanguage());

        this.lastShape = ChartView.getShape(this.props.config);

        this.chartOption = new ChartOption(moment, this.props.themeType, calcTextWidth, undefined, this.props.compact);
        this.chartOption.setHoverHelper(this.hoverHelper);
    }

    /** Lets the tooltip find the line nearest to the mouse, see `ChartOption.keepNearestLine` */
    private readonly hoverHelper: ChartHoverHelper = {
        getPointerY: () => this.pointerY,
        valueToPixel: (yAxisIndex, value) =>
            this.echartsReact.getEchartsInstance().convertToPixel({ yAxisIndex }, value),
        isSeriesVisible: seriesIndex => {
            // `getModel` is not public, but `getOption` would copy all values at every move of the mouse
            const chart = this.echartsReact.getEchartsInstance() as unknown as {
                getModel(): {
                    getSeriesByIndex(index: number): unknown;
                    isSeriesFiltered(series: unknown): boolean;
                };
            };
            const model = chart.getModel();
            const series = model.getSeriesByIndex(seriesIndex);
            return !!series && !model.isSeriesFiltered(series);
        },
    };

    private readonly onPointerMove = (event: MouseEvent | TouchEvent): void => {
        const clientY = 'touches' in event ? event.touches[0]?.clientY : event.clientY;
        const rect = this.pointerDom?.getBoundingClientRect();
        if (clientY !== undefined && rect?.height) {
            // A page that scales the chart, e.g. a vis-2 view, makes the rectangle differ from the pixels
            this.pointerY = ((clientY - rect.top) * this.pointerDom.offsetHeight) / rect.height;
        }
    };

    /**
     * echarts does not tell the tooltip where the mouse is. The listeners catch the event on its way down
     * to the handler of echarts, so the position is already up to date when the tooltip is built.
     */
    trackPointer(dom: HTMLElement | null): void {
        if (this.pointerDom) {
            this.pointerDom.removeEventListener('mousemove', this.onPointerMove, true);
            this.pointerDom.removeEventListener('touchstart', this.onPointerMove, true);
            this.pointerDom.removeEventListener('touchmove', this.onPointerMove, true);
        }
        this.pointerDom = dom;
        if (dom) {
            dom.addEventListener('mousemove', this.onPointerMove, { capture: true, passive: true });
            dom.addEventListener('touchstart', this.onPointerMove, { capture: true, passive: true });
            dom.addEventListener('touchmove', this.onPointerMove, { capture: true, passive: true });
        }
    }

    componentDidMount(): void {
        window.addEventListener('resize', this.onResize);
    }

    componentWillUnmount(): void {
        if (this.resetZoomAndTiltTimer) {
            clearTimeout(this.resetZoomAndTiltTimer);
            this.resetZoomAndTiltTimer = null;
        }

        if (this.timerResize) {
            clearTimeout(this.timerResize);
            this.timerResize = null;
        }

        if (this.updatePropertiesTimeout) {
            clearTimeout(this.updatePropertiesTimeout);
            this.updatePropertiesTimeout = null;
        }

        if (this.updateLegendTimeout) {
            clearTimeout(this.updateLegendTimeout);
            this.updateLegendTimeout = null;
        }

        if (this.updateDataTimer) {
            clearTimeout(this.updateDataTimer);
            this.updateDataTimer = null;
        }

        window.removeEventListener('resize', this.onResize);
        this.trackPointer(null);
    }

    /**
     * Everything that decides HOW a chart is built, not only what it shows.
     *
     * echarts merges a new option into the one it already has. A switch from the bars to a donut
     * would therefore leave the axes, the grid and the old series standing under the ring, because
     * the new option simply does not mention them. Whenever this signature changes, the instance is
     * cleared first and the option is set without merging.
     */
    static getShape(config: ChartConfigMore): string {
        const ids: string[] = config?.l?.map((item: ChartLineConfigMore): string => item.id) || [];
        ids.sort();

        return JSON.stringify({
            ids,
            mode: config?.chartMode || 'mixed',
            // A gauge is one series per line as rings and a single one as a speedometer
            gaugeShape: config?.gaugeShape || 'ring',
            types: config?.l?.map((item: ChartLineConfigMore): ChartType => item.chartType) || [],
            // These three decide if the series with the sum of a stack exists at all
            barSum: !!config?.barSum,
            barMode: config?.barMode || 'stacked',
            axes: config?.l?.map((item: ChartLineConfigMore): number | undefined => item.commonYAxis) || [],
        });
    }

    updateProperties = (props: ChartViewProps): void => {
        this.updatePropertiesTimeout = null;
        if (this.echartsReact && typeof this.echartsReact.getEchartsInstance === 'function') {
            const chartInstance = this.echartsReact.getEchartsInstance();
            const shape = ChartView.getShape(props.config);
            const changed = shape !== this.lastShape;
            // A chart of another shape must not be merged into the old one
            if (changed) {
                this.lastShape = shape;
                chartInstance.clear();
            }

            this.option = this.chartOption.getOption(props.data, props.config, props.actualValues, props.categories);
            this.applySelected();
            if (this.debug) {
                console.log(
                    `[ChartView ] [${new Date().toISOString()}] updateProperties: {min: ${(this.option.xAxis as XAXisOption[])[0].min as number}, ${(this.option.xAxis as XAXisOption[])[0].max as number}}`,
                );
            }
            try {
                chartInstance.setOption(this.option, changed);
            } catch {
                console.error(`Cannot apply options: ${JSON.stringify(this.option)}`);
            }
        }
    };

    /**
     * Do the series themselves draw the actual values - a gauge, a donut, a bar of the current value?
     * Then a new value needs the whole option, otherwise only the legend shows it.
     */
    static seriesShowActualValues(config: ChartConfigMore): boolean {
        return (
            config?.chartMode === 'gauge' ||
            config?.chartMode === 'donut' ||
            config?.chartMode === 'barCurrent' ||
            !!config?.l?.some((line: ChartLineConfigMore): boolean => line.aggregate === 'current')
        );
    }

    /** Writes only the legend again: the actual values in it changed, nothing that the series draw */
    updateLegend = (props: ChartViewProps): void => {
        this.updateLegendTimeout = null;
        if (this.option && this.echartsReact && typeof this.echartsReact.getEchartsInstance === 'function') {
            this.option.legend = this.chartOption.getLegend(props.actualValues);
            this.applySelected();
            if (this.option.legend) {
                this.echartsReact.getEchartsInstance().setOption({ legend: this.option.legend });
            }
        }
    };

    UNSAFE_componentWillReceiveProps(props: ChartViewProps): void {
        // The colors of the texts, the axes and the series come from the theme while the option is built,
        // so a page that turns dark while the chart stands must build the option again
        const themeChanged = props.themeType !== this.props.themeType;
        if (themeChanged) {
            this.chartOption = new ChartOption(moment, props.themeType, calcTextWidth, undefined, props.compact);
            this.chartOption.setHoverHelper(this.hoverHelper);
            this.option = null;
        }

        // The model hands over the actual values as the same array, with the new values written into it,
        // so their change cannot be seen here - but everything the option is built of can. Only that needs
        // the whole option again; a new actual value alone changes nothing but the legend.
        const rebuild =
            themeChanged ||
            !this.option ||
            props.data !== this.props.data ||
            props.config !== this.props.config ||
            props.compact !== this.props.compact ||
            // A line chart gets a new empty array for the categories every time
            (props.categories !== this.props.categories &&
                !!(props.categories?.length || this.props.categories?.length)) ||
            ChartView.seriesShowActualValues(props.config);

        // A pending update builds the legend as well
        if (rebuild || this.updatePropertiesTimeout) {
            if (this.updateLegendTimeout) {
                clearTimeout(this.updateLegendTimeout);
                this.updateLegendTimeout = null;
            }
            this.updatePropertiesTimeout && clearTimeout(this.updatePropertiesTimeout);
            this.updatePropertiesTimeout = setTimeout(this.updateProperties, 100, props);
        } else if (props.config?.legActual && props.config.legend && props.config.legend !== 'dialog') {
            this.updateLegendTimeout && clearTimeout(this.updateLegendTimeout);
            this.updateLegendTimeout = setTimeout(this.updateLegend, 100, props);
        }
    }

    /**
     * The buttons on the right edge hang under each other, one slot apart. The range selector is drawn
     * between the image and the CSV button, so both of them keep the place they had without it.
     */
    getButtonTop(button: 'range' | 'exportData' | 'copy'): number {
        // Without an image button above it the range selector takes its place and moves nothing
        const shift = this.props.config.rangeSelector && this.props.config.export ? BUTTON_SLOT : 0;

        if (button === 'range') {
            return (this.props.config.export ? styles.exportDataButton.top : styles.saveImageButton.top) as number;
        }
        if (button === 'exportData') {
            return (styles.exportDataButton.top as number) + shift;
        }
        return (styles.copyButton.top as number) + shift;
    }

    showsRangeSelector(): boolean {
        return (
            !!this.props.config.rangeSelector &&
            this.props.config.timeType !== 'static' &&
            this.props.config.chartMode !== 'donut' &&
            this.props.config.chartMode !== 'gauge'
        );
    }

    renderRangeSelector(): React.JSX.Element | null {
        if (!this.showsRangeSelector()) {
            return null;
        }

        return (
            <>
                <IconRange
                    color={this.getThemedConfig().exportColor || 'default'}
                    style={{ ...styles.rangeButton, top: this.getButtonTop('range') }}
                    title={I18n.t('Chart time range')}
                    onClick={(event: React.MouseEvent<SVGElement>) =>
                        this.setState({ rangeMenuAnchorEl: event.currentTarget })
                    }
                />
                <Menu
                    anchorEl={this.state.rangeMenuAnchorEl}
                    open={!!this.state.rangeMenuAnchorEl}
                    onClose={() => this.setState({ rangeMenuAnchorEl: null })}
                    anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                    transformOrigin={{ vertical: 'top', horizontal: 'right' }}
                >
                    {Object.entries(rangeOptions).map(([value, label]) => (
                        <MenuItem
                            key={value}
                            selected={this.props.config.range?.toString() === value}
                            onClick={() => {
                                const range: ChartRangeOptions = value.match(/^\d+$/)
                                    ? parseInt(value, 10)
                                    : (value as ChartRangeOptions);
                                this.setState({ rangeMenuAnchorEl: null });
                                // The new range replaces a zoomed window, so the reset button has nothing to reset
                                if (this.divResetButton.current) {
                                    this.divResetButton.current.style.display = 'none';
                                }
                                this.props.onRangeSelectorChange(range);
                            }}
                        >
                            {I18n.t(label)}
                        </MenuItem>
                    ))}
                </Menu>
            </>
        );
    }

    onResize = (): void => {
        if (this.timerResize) {
            clearTimeout(this.timerResize);
        }

        this.timerResize = setTimeout(() => {
            this.timerResize = null;
            this.componentDidUpdate();
        });
    };

    /* onChange = (id, state) => {
        if (id === this.props.obj._id &&
            state &&
            this.rangeValues &&
            (!this.rangeValues.length || this.rangeValues[this.rangeValues.length - 1].ts < state.ts)) {

            this.chartValues && this.chartValues.push({val: state.val, ts: state.ts});
            this.rangeValues.push({val: state.val, ts: state.ts});

            // update only if end is near to now
            if (state.ts >= this.chart.min && state.ts <= this.chart.xMax + 300000) {
                this.updateChart();
            }
        }
    }; */

    /* updateChart(start, end, withReadData, cb) {
        if (start) {
            this.start = start;
        }
        if (end) {
            this.end = end;
        }
        start = start || this.start;
        end   = end   || this.end;

        this.readTimeout && clearTimeout(this.readTimeout);

        this.readTimeout = setTimeout(() => {
            this.readTimeout = null;

            const diff = this.chart.xMax - this.chart.xMin;
            if (diff !== this.chart.diff) {
                this.chart.diff        = diff;
                this.chart.withTime    = this.chart.diff < 3600000 * 24 * 7;
                this.chart.withSeconds = this.chart.diff < 60000 * 30;
            }

            if (withReadData) {
                this.readHistory(start, end)
                    .then(values => {
                        typeof this.echartsReact.getEchartsInstance === 'function' && this.echartsReact.getEchartsInstance().setOption({
                            series: [{data: this.convertData(values)}],
                            xAxis: {
                                min: this.chart.xMin,
                                max: this.chart.xMax,
                            }
                        }, true);
                        cb && cb();
                    });
            } else {
                typeof this.echartsReact.getEchartsInstance === 'function' && this.echartsReact.getEchartsInstance().setOption({
                    series: [{data: this.convertData()}],
                    xAxis: {
                        min: this.chart.xMin,
                        max: this.chart.xMax,
                    }
                }, true);
                cb && cb();
            }
        }, 400);
    } */

    /**
     * Stop the zoom and the pan at the end of the time range, unless the user allowed the future.
     *
     * The width of the visible range is kept, so a pan runs against a wall instead of being stretched.
     * The start is not limited: scrolling back into the history must stay possible.
     */
    limitRange(): void {
        const limit = this.props.config.zoomLimitEnd;
        if (this.props.config.noZoomLimit || !limit) {
            return;
        }
        const chart = this.chartOption.getHelperChartData();
        if (chart.xMax > limit) {
            const diff = chart.xMax - chart.xMin;
            chart.xMax = limit;
            chart.xMin = limit - diff;
        }
    }

    setNewRange(updateChart?: boolean): void {
        this.limitRange();

        const chart = this.chartOption.getHelperChartData();
        chart.diff = chart.xMax - chart.xMin;
        chart.withTime = chart.diff < 3600000 * 24 * 7;
        chart.withSeconds = chart.diff < 60000 * 30;

        console.log(
            `[ChartView ] [${new Date().toISOString()}] setNewRange: ${!!updateChart}, {min: ${new Date(chart.xMin).toString()}, max: ${new Date(chart.xMax).toString()}}`,
        );

        if (updateChart) {
            if (this.updateDataTimer) {
                clearTimeout(this.updateDataTimer);
                this.updateDataTimer = null;
            }
            this.props.onRangeChange && this.props.onRangeChange({ start: chart.xMin, end: chart.xMax });
            this.startResetZoomTimer();
        } else {
            console.log(`[ChartView ] [${new Date().toISOString()}] setOption in setNewRange`);
            (this.option.xAxis as XAXisOption[])[0].min = chart.xMin;
            (this.option.xAxis as XAXisOption[])[0].max = chart.xMax;

            try {
                typeof this.echartsReact?.getEchartsInstance === 'function' &&
                    this.echartsReact.getEchartsInstance().setOption({
                        xAxis: {
                            min: chart.xMin,
                            max: chart.xMax,
                        },
                    });
            } catch {
                console.error(`Cannot apply options 1: ${JSON.stringify(this.option)}`);
            }
        }
    }

    /** "Reset zoom after idle": the time range comes back after a while without a zoom, a pan or a step */
    startResetZoomTimer(): void {
        if (!this.props.config.resetZoom) {
            return;
        }
        this.resetZoomAndTiltTimer && clearTimeout(this.resetZoomAndTiltTimer);
        this.resetZoomAndTiltTimer = setTimeout(() => {
            this.resetZoomAndTiltTimer = null;
            if (this.divResetButton.current) {
                this.divResetButton.current.style.display = 'none';
            }
            this.props.onRangeChange && this.props.onRangeChange();
        }, 1000 * this.props.config.resetZoom);
    }

    /** Moves the time range back or forward by its length, for the arrows and the arrow keys */
    step(direction: -1 | 1): void {
        if (!this.props.onRangeStep) {
            return;
        }
        // A turn of the wheel hands its window to the model only after a second, but the step must start from it
        if (this.updateDataTimer) {
            this.setNewRange(true);
        }
        const moved = this.props.onRangeStep(direction);

        // As after a pan, the reset button brings the time range back
        if (this.divResetButton.current) {
            this.divResetButton.current.style.display = moved ? 'block' : 'none';
        }
        if (moved) {
            this.startResetZoomTimer();
        } else if (this.resetZoomAndTiltTimer) {
            clearTimeout(this.resetZoomAndTiltTimer);
            this.resetZoomAndTiltTimer = null;
        }
    }

    hasStepButtons(): boolean {
        return !!this.props.onRangeStep && ChartOption.hasStepButtons(this.props.config, this.props.compact);
    }

    /**
     * The arrow keys step like the arrows, while the chart has the focus. The menu of the range selector and the
     * dialogs are portals: their keys bubble up here through React, although they stand outside of this div.
     */
    private readonly onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>): void => {
        // Alt + arrow is "back" and "forward" of the browser
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
            return;
        }
        if (!(event.target instanceof Node) || !this.divRef.current?.contains(event.target)) {
            return;
        }
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            event.preventDefault();
            this.step(event.key === 'ArrowLeft' ? -1 : 1);
        }
    };

    /** A click into the chart gives it the focus for the arrow keys, even if echarts swallows the mouse button */
    private readonly onPointerDownCapture = (event: React.PointerEvent<HTMLDivElement>): void => {
        const div = this.divRef.current;
        if (
            div &&
            event.target instanceof Node &&
            div.contains(event.target) &&
            !div.contains(document.activeElement)
        ) {
            div.focus({ preventScroll: true });
        }
    };

    /** The first free place under the buttons on the right edge */
    getRightToolbarEnd(): number {
        const tops: number[] = [];
        if (this.props.config.export) {
            tops.push(styles.saveImageButton.top as number);
        }
        if (this.showsRangeSelector()) {
            tops.push(this.getButtonTop('range'));
        }
        if (this.props.config.exportData) {
            tops.push(this.getButtonTop('exportData'));
        }
        if (window.location.port === '3000') {
            tops.push(this.getButtonTop('copy'));
        }
        return tops.length ? Math.max(...tops) + BUTTON_SLOT : 0;
    }

    /**
     * An arrow at each side of the chart moves the time range by its length: one week back for 7 days, the month
     * before for "this month". `ChartOption` keeps the place beside the grid free for them.
     */
    renderStepButtons(): React.JSX.Element | null {
        // Before the first measuring there is no chart to stand beside, and no middle of its height
        if (!this.hasStepButtons() || this.state.chartHeight === null) {
            return null;
        }
        // In the middle of the height, but not over the buttons on the right edge
        const top = Math.max(
            Math.round((this.state.chartHeight || 0) / 2 - STEP_BUTTON_WIDTH / 2),
            this.getRightToolbarEnd(),
        );
        const color = this.getThemedConfig().exportColor || undefined;

        return (
            <>
                <IconStepBack
                    color={color}
                    style={{ ...styles.stepButton, top, left: 5 }}
                    title={`${I18n.t('Previous period')} (←)`}
                    onClick={() => this.step(-1)}
                />
                <IconStepForward
                    color={color}
                    style={{ ...styles.stepButton, top, right: 5 }}
                    title={`${I18n.t('Next period')} (→)`}
                    onClick={() => this.step(1)}
                />
            </>
        );
    }

    setNewYAxis(yAxis: YAXisOption[]): void {
        // console.log(`[ChartView ] [${new Date().toISOString()}] setOption in setNewRange`);
        this.option.yAxis = yAxis;

        try {
            typeof this.echartsReact?.getEchartsInstance === 'function' &&
                this.echartsReact.getEchartsInstance().setOption({ yAxis });
        } catch {
            console.error(`Cannot apply options 2: ${JSON.stringify(this.option)}`);
        }
    }

    onMouseMove = (e: MouseEvent): void => {
        if (this.mouseDown) {
            if (this.divResetButton.current && this.divResetButton.current.style.display !== 'block') {
                this.divResetButton.current.style.display = 'block';
            }

            const chart = this.chartOption.getHelperChartData();

            if (e.shiftKey) {
                chart.yMoved = true;
                const moved = chart.lastY - (e.offsetY - chart.padTop);
                chart.lastY = e.offsetY - chart.padTop;
                const height = this.state.chartHeight - chart.padTop - chart.padBottom;

                let shift;
                let diff;
                chart._yAxis.forEach(axis => {
                    diff = (axis.max as number) - (axis.min as number);
                    shift = (moved * diff) / height;
                    (axis.min as number) -= shift;
                    (axis.max as number) -= shift;
                });

                this.setNewYAxis(chart._yAxis);
            } else {
                chart.xMoved = true;
                const moved = chart.lastX - (e.offsetX - chart.padLeft);
                chart.lastX = e.offsetX - chart.padLeft;
                const diff = chart.xMax - chart.xMin;
                const width = this.state.chartWidth - chart.padRight - chart.padLeft;

                const shift = Math.round((moved * diff) / width);
                chart.xMin += shift;
                chart.xMax += shift;
                this.setNewRange();
            }
        }
    };

    onMouseDown = (e: MouseEvent): void => {
        this.mouseDown = true;
        const chart = this.chartOption.getHelperChartData();
        chart.lastX = e.offsetX;
        chart.lastY = e.offsetY;
        chart.yMoved = false;
        chart.xMoved = false;
        chart._yAxis = JSON.parse(JSON.stringify(chart.yAxis));

        if (this.zr && !this.zrMousemove) {
            this.zrMousemove = true;
            this.zr.on('mousemove', this.onMouseMove);
        }

        const config = this.props.config;
        if (config.live && this.props.onRangeChange) {
            console.log('Stop update');
            this.props.onRangeChange({ stopLive: true });
        }
    };

    onMouseUp = (): void => {
        this.mouseDown = false;
        const chart = this.chartOption.getHelperChartData();
        if (chart.xMoved) {
            this.setNewRange(true);
        }

        if (this.zr && this.zrMousemove) {
            this.zrMousemove = false;
            this.zr.off('mousemove', this.onMouseMove);
        }
    };

    onMouseWheel = (e: WheelEvent | { event: WheelEvent }): void => {
        const chart = this.chartOption.getHelperChartData();
        const wheelEvent: WheelEvent =
            (e as WheelEvent).deltaY === undefined && (e as WheelEvent).deltaX === undefined
                ? (e as { event: WheelEvent }).event
                : (e as WheelEvent);

        if (wheelEvent.shiftKey) {
            const height = this.state.chartHeight - chart.padBottom - chart.padTop;
            const y = wheelEvent.offsetY - chart.padTop;
            const pos = y / height;
            const amount = wheelEvent.deltaY > 0 || wheelEvent.deltaX > 0 ? 1.1 : 0.9;
            const yAxis = JSON.parse(JSON.stringify(chart.yAxis));

            chart.yAxis.forEach(axis => {
                let diff = (axis.max as number) - (axis.min as number);
                const oldDiff = diff;
                diff *= amount;
                const move = oldDiff - diff;

                (axis.max as number) += move * (1 - pos);
                (axis.min as number) -= move * pos;
            });

            this.setNewYAxis(yAxis);
        } else {
            let diff = chart.xMax - chart.xMin;
            const width = this.state.chartWidth - chart.padRight - chart.padLeft;
            const x = wheelEvent.offsetX - chart.padLeft;
            const pos = x / width;

            const oldDiff = diff;

            const amount = wheelEvent.deltaY > 0 || wheelEvent.deltaX > 0 ? 1.1 : 0.9;
            diff *= amount;
            const move = oldDiff - diff;
            chart.xMax += move * (1 - pos);
            chart.xMin -= move * pos;

            this.setNewRange();
            if (this.updateDataTimer) {
                clearTimeout(this.updateDataTimer);
            }
            this.updateDataTimer = setTimeout(() => this.setNewRange(true), 1000);
        }
    };

    onTouchStart = (e: TouchEvent): void => {
        this.mouseDown = true;

        const touches: TouchList =
            e.touches ||
            // @ts-expect-error fix later
            e.originalEvent.touches;

        if (touches) {
            e.preventDefault();
            e.stopImmediatePropagation();
            const chart = this.chartOption.getHelperChartData();
            chart.lastX = touches[touches.length - 1].pageX;

            if (touches.length > 1) {
                chart.lastWidth = Math.round(Math.abs(touches[0].pageX - touches[1].pageX));
            } else {
                chart.lastWidth = null;
            }
        }
    };

    onTouchEnd = (e: TouchEvent): void => {
        if (this.mouseDown) {
            e.stopImmediatePropagation();
            e.preventDefault();
            this.mouseDown = false;
            this.setNewRange(true);
        }
    };

    onTouchMove = (e: TouchEvent): void => {
        const touches: TouchList =
            e.touches ||
            // @ts-expect-error fix later
            e.originalEvent.touches;

        if (!touches) {
            return;
        }
        const chart = this.chartOption.getHelperChartData();
        const pageX = touches[touches.length - 1].pageX - chart.padLeft;
        if (this.mouseDown) {
            e.preventDefault();
            e.stopImmediatePropagation();

            if (this.divResetButton.current && this.divResetButton.current.style.display !== 'block') {
                this.divResetButton.current.style.display = 'block';
            }

            if (touches.length > 1) {
                console.log(`touch move: ${touches.length}`);
                // zoom
                const fingerWidth = Math.round(Math.abs(touches[0].pageX - touches[1].pageX));
                if (chart.lastWidth !== null && fingerWidth !== chart.lastWidth) {
                    let diff = chart.xMax - chart.xMin;
                    const chartWidth = this.state.chartWidth - chart.padRight - chart.padLeft;

                    const amount = fingerWidth > chart.lastWidth ? 1.05 : 0.95;
                    const positionX =
                        touches[0].pageX > touches[1].pageX
                            ? touches[1].pageX - chart.padLeft + fingerWidth / 2
                            : touches[0].pageX - chart.padLeft + fingerWidth / 2;

                    const pos = positionX / chartWidth;

                    const oldDiff = diff;
                    diff *= amount;
                    const move = oldDiff - diff;

                    console.log(
                        `Move: ${Math.round(move / 1000)} => ${Math.round((move * pos) / 1000)} -- ${Math.round((move * (1 - pos)) / 1000)}`,
                    );

                    chart.xMax += move * (1 - pos);
                    chart.xMin -= move * pos;

                    chart.xMax = Math.round(chart.xMax);
                    chart.xMin = Math.round(chart.xMin);

                    this.setNewRange();
                }
                chart.lastWidth = fingerWidth;
            } else {
                // swipe
                const moved = chart.lastX - pageX;
                const diff = chart.xMax - chart.xMin;
                const chartWidth = this.state.chartWidth - chart.padRight - chart.padLeft;

                const shift = Math.round((moved * diff) / chartWidth);
                chart.xMin += shift;
                chart.xMax += shift;

                this.setNewRange();
            }
        }
        chart.lastX = pageX;
    };

    installEventHandlers(instance?: EChartsInstance): void {
        if (this.props.compact || !this.props.config.zoom || !ChartOption.hasTimeAxis(this.props.config)) {
            return;
        }
        const eChartInstance =
            instance || (this.echartsReact?.getEchartsInstance ? this.echartsReact.getEchartsInstance() : null);
        this.zr = eChartInstance?.getZr();
        const items = this.divRef.current?.getElementsByClassName('echarts-for-react');
        const div = items?.[0];

        if (this.zr && this.props.config.zoom /* && !this.zrIobInstalled*/) {
            this.zrIobInstalled = true;

            if (!this.option?.useCanvas) {
                this.zr.off('mousedown', this.onMouseDown);
                this.zr.off('mouseup', this.onMouseUp);
                this.zr.off('mousewheel', this.onMouseWheel);

                this.zr.on('mousedown', this.onMouseDown);
                this.zr.on('mouseup', this.onMouseUp);
                this.zr.on('mousewheel', this.onMouseWheel);
            } else if (div) {
                div.addEventListener('touchstart', this.onTouchStart, false);
                div.addEventListener('touchend', this.onTouchEnd, false);
                div.addEventListener('touchmove', this.onTouchMove, false);
            }
        } else if (this.zr && !this.props.config.zoom && this.zrIobInstalled) {
            this.zrIobInstalled = false;

            if (!this.option?.useCanvas) {
                this.zr.off('mousedown', this.onMouseDown);
                this.zr.off('mouseup', this.onMouseUp);
                this.zr.off('mousewheel', this.onMouseWheel);
                if (this.zr && this.zrMousemove) {
                    this.zrMousemove = false;
                    this.zr.off('mousemove', this.onMouseMove);
                }
            } else if (div) {
                div.removeEventListener('touchstart', this.onTouchStart, false);
                div.removeEventListener('touchend', this.onTouchEnd, false);
                div.removeEventListener('touchmove', this.onTouchMove, false);
            }
        }
    }

    applySelected(): void {
        if (this.props.config.legend === 'dialog') {
            // remove unselected series
            this.option.legend = {
                data: this.props.config.l.map(oneLine => oneLine.name),
                show: false,
                selected: {},
            };
            this.props.config.l.forEach(
                oneLine =>
                    ((this.option.legend as LegendComponentOption).selected[oneLine.name] =
                        !this.state.excluded.includes(oneLine.id)),
            );
        } else if (this.selected && this.option.legend) {
            // merge selected
            Object.keys(this.selected).forEach(
                name => ((this.option.legend as LegendComponentOption).selected[name] = this.selected[name]),
            );
        }
    }

    renderChart(): React.JSX.Element {
        if (this.props.data) {
            this.option =
                this.option ||
                this.chartOption.getOption(
                    this.props.data,
                    this.props.config,
                    this.props.actualValues,
                    this.props.categories,
                );

            if (this.props.config.title) {
                window.document.title = this.props.config.title;
            } else if (this.props.config.presetId) {
                window.document.title = this.props.config.presetId;
            }

            if (this.debug) {
                console.log(`[ChartView ] [${new Date().toISOString()}] render chart`);
            }

            this.applySelected();

            return (
                <ReactEchartsCore
                    key="chart"
                    ref={(e: EChartsReactCore): void => {
                        this.echartsReact = e;
                    }}
                    onChartReady={(instance: EChartsInstance): void => {
                        this.installEventHandlers(instance);
                        this.trackPointer(instance.getDom());
                    }}
                    echarts={echarts}
                    option={this.option}
                    notMerge
                    lazyUpdate
                    theme={this.option.theme}
                    style={{ height: `${this.state.chartHeight}px`, width: '100%' }}
                    opts={this.option && this.option.useCanvas ? undefined : { renderer: 'svg' }}
                    onEvents={{
                        /* datazoom: e => {
                        const {startValue, endValue} = e.batch[0];
                        this.updateChart(startValue, endValue, true);
                    }, */
                        // triggered while changing the legend selected
                        legendselectchanged: (params: {
                            /** change legend name */
                            name: string;
                            // table of all legends selecting states
                            selected: { [name: string]: boolean };
                        }) => {
                            this.selected = JSON.parse(JSON.stringify(params.selected));
                        },
                        //rendered: () => this.installEventHandlers(),
                    }}
                />
            );
        }
        console.log('No chart 111!!!');

        return <LinearProgress />;
    }

    componentDidUpdate(): void {
        if (this.divRef.current) {
            const borderWidth =
                this.props.config.noBorder !== 'noborder'
                    ? parseFloat(this.props.config.border_width as unknown as string) || 0
                    : 0;
            const borderPadding = parseFloat(this.props.config.border_padding as unknown as string) || 0;
            const chartHeight = this.divRef.current.offsetHeight - (borderWidth + borderPadding) * 2;
            if (this.state.chartHeight !== chartHeight) {
                const chartWidth = this.divRef.current.offsetWidth - (borderWidth + borderPadding) * 2;
                setTimeout(() => this.setState({ chartHeight, chartWidth }), 10);
            }
        }
    }

    renderResetButton(): React.JSX.Element {
        return (
            <Fab
                ref={this.divResetButton}
                size="small"
                color="default"
                sx={overlayButtonSx}
                style={{ ...styles.resetButton, display: 'none' }}
                title={I18n.t('Reset pan and zoom')}
                onClick={() => {
                    if (this.divResetButton.current) {
                        this.divResetButton.current.style.display = 'none';
                    }
                    this.props.onRangeChange && this.props.onRangeChange();
                }}
            >
                <IconReset />
            </Fab>
        );
    }

    /** The preset with the colors of the current theme, see `ChartOption.applyThemeColors` */
    getThemedConfig(): ChartConfigMore {
        return ChartOption.applyThemeColors(this.props.config, this.props.themeType);
    }

    renderSaveImageButton(): React.JSX.Element | null {
        if (this.props.config.export) {
            return (
                <IconSaveImage
                    color={this.getThemedConfig().exportColor || 'default'}
                    style={styles.saveImageButton}
                    title={
                        this.option && this.option.useCanvas ? I18n.t('Save chart as png') : I18n.t('Save chart as svg')
                    }
                    onClick={() => {
                        if (this.echartsReact && typeof this.echartsReact.getEchartsInstance === 'function') {
                            const chartInstance = this.echartsReact.getEchartsInstance();
                            let base64 = chartInstance.getDataURL({
                                pixelRatio: 2, // only for png
                                backgroundColor:
                                    this.getThemedConfig().window_bg ||
                                    (this.props.themeType === 'dark' ? '#000' : '#FFF'),
                            });

                            // Add background to SVG
                            if (!this.option || !this.option.useCanvas) {
                                try {
                                    const data = base64.split(',');
                                    // decode base64
                                    let xml = decodeURIComponent(data[1]);
                                    xml = xml.replace(
                                        'fill="none"',
                                        `fill="${this.getThemedConfig().window_bg || (this.props.themeType === 'dark' ? '#000' : '#FFF')}"`,
                                    );
                                    xml = xml.replace(
                                        'fill="transparent"',
                                        `fill="${this.getThemedConfig().window_bg || (this.props.themeType === 'dark' ? '#000' : '#FFF')}"`,
                                    );
                                    base64 = `${data[0]},${encodeURIComponent(xml)}`;
                                } catch (e) {
                                    console.warn(`cannot attach background: ${e}`);
                                }
                            }

                            const downloadLink = document.createElement('a');
                            document.body.appendChild(downloadLink);

                            downloadLink.href = base64;
                            downloadLink.target = '_self';
                            let name;
                            if (this.props.config.l.length === 1) {
                                name = this.props.config.l[0].name;
                            } else {
                                name = 'chart';
                            }
                            const option = this.option;
                            const series:
                                | (
                                      | RegisteredSeriesOption['radar']
                                      | RegisteredSeriesOption['line']
                                      | RegisteredSeriesOption['scatter']
                                      | RegisteredSeriesOption['bar']
                                  )[]
                                | undefined = option?.series as (
                                | RegisteredSeriesOption['radar']
                                | RegisteredSeriesOption['line']
                                | RegisteredSeriesOption['scatter']
                                | RegisteredSeriesOption['bar']
                            )[];

                            if (series?.[0]?.data?.length) {
                                const date = new Date(
                                    (option.xAxis as XAXisOption[])[0].max ||
                                        // @ts-expect-error fix later
                                        series[0].data[series[0].data.length - 1].value[0],
                                );
                                try {
                                    downloadLink.download =
                                        `${date.getFullYear()}_${(date.getMonth() + 1).toString().padStart(2, '0')}_${date.getDate().toString().padStart(2, '0')}` +
                                        `_${date.getHours().toString().padStart(2, '0')}_${date.getMinutes().toString().padStart(2, '0')}_${name}.${this.option && this.option.useCanvas ? 'png' : 'svg'}`;
                                    downloadLink.click();
                                } catch (e) {
                                    console.error(`Cannot access download: ${e}`);
                                    window.alert(I18n.t('Unfortunately your browser does not support this feature'));
                                }
                            } else {
                                window.alert(I18n.t('No data found'));
                            }
                        }
                    }}
                />
            );
        }
        return null;
    }

    exportData(): void {
        const chart = this.chartOption.getHelperChartData();
        this.setState({ exporting: true }, () =>
            this.props
                .exportData(chart.xMin, chart.xMax, this.state.excluded)
                .then(data => this.downloadCsv(data, chart.xMin))
                .catch(e => console.error(`Cannot export data: ${e}`))
                .finally(() => this.setState({ exporting: false })),
        );
    }

    static readHeaderFormat(): 'id' | 'name' | 'both' {
        const format = window.localStorage.getItem('Chart.csvHeader');
        return format === 'name' || format === 'both' ? format : 'id';
    }

    /**
     * The column headers of the CSV export: the object ID, the name of the line, or both as `name|ID` (#1329)
     *
     * @param ids the exported object IDs
     */
    getCsvHeaders(ids: string[]): string[] {
        const format = this.state.headerFormat;
        const names = ids.map(id => {
            if (format === 'id') {
                return id;
            }
            // `;`, `"` and line breaks would break the CSV
            const name = (this.props.config.l.find(line => line.id === id && line.name)?.name || '')
                .replace(/[;"\r\n]+/g, ' ')
                .trim();
            if (!name) {
                return id;
            }
            return format === 'both' ? `${name}|${id}` : name;
        });
        // a name used by several objects gets the ID to keep the columns unique
        return names.map((name, i) => (names.indexOf(name) !== names.lastIndexOf(name) ? `${name}|${ids[i]}` : name));
    }

    downloadCsv(data: { [objectId: string]: SeriesData[] }, xMin: number): void {
        const header = ['time', ...this.getCsvHeaders(Object.keys(data))];
        const table: number[][] = [];
        Object.keys(data).forEach((id, i) => {
            data[id].forEach(value => {
                // The first element is always timestamp
                const line: number[] = [value.ts];
                line[i + 1] = value.val as number;
                table.push(line);
            });
        });
        table.sort((a, b) => a[0] - b[0]);

        // try to combine same time
        for (let i = 0; i < table.length - 1; i++) {
            if (table[i][0] === table[i + 1][0]) {
                for (let j = 1; j < table[i].length; j++) {
                    if (table[i + 1][j] !== undefined) {
                        table[i][j] = table[i + 1][j];
                    }
                }
                table.splice(i + 1, 1);
                i--;
            }
        }
        const lines: string[] = [];
        const timeFormat = this.state.timeFormat;
        table.forEach(line => {
            let date: string;
            if (timeFormat === 'iso') {
                const time = new Date(line.shift());
                date = time.toISOString();
            } else if (timeFormat === 'locale') {
                const time = new Date(line.shift());
                date = `${time.toLocaleDateString()} ${time.toLocaleTimeString()}.${time.getMilliseconds().toString().padStart(3, '0')}`;
            } else {
                date = line.shift().toString();
            }
            lines.push(`${date};${line.join(';')}`);
        });

        let name;
        if (this.props.config.l.length === 1) {
            name = this.props.config.l[0].name;
        } else {
            name = 'chart';
        }
        const date = new Date(xMin);

        // The file was a `data:` URL with the raw text in it. Firefox removes the line breaks from a URL, so the
        // whole file ended up in one line, and a `#` in an ID cut it off as the start of the fragment (#1282)
        const url = URL.createObjectURL(
            new Blob([`${header.join(';')}\n${lines.join('\n')}`], { type: 'text/csv;charset=utf-8' }),
        );
        const downloadLink = document.createElement('a');
        downloadLink.href = url;
        downloadLink.target = '_self';
        document.body.appendChild(downloadLink);
        try {
            downloadLink.download =
                `${date.getFullYear()}_${(date.getMonth() + 1).toString().padStart(2, '0')}_${date.getDate().toString().padStart(2, '0')}` +
                `_${date.getHours().toString().padStart(2, '0')}_${date.getMinutes().toString().padStart(2, '0')}_${name}.csv`;
            downloadLink.click();
        } catch (e) {
            console.error(`Cannot access download: ${e}`);
            window.alert(I18n.t('Unfortunately your browser does not support this feature'));
        } finally {
            document.body.removeChild(downloadLink);
            // The browser reads the file asynchronously after the click
            setTimeout(() => URL.revokeObjectURL(url), 1000);
        }
    }

    renderExportDataButton(): React.JSX.Element | null {
        if (this.props.config.exportData) {
            return (
                <IconExportData
                    color={this.getThemedConfig().exportDataColor || 'default'}
                    style={{
                        ...styles.exportDataButton,
                        top: this.getButtonTop('exportData'),
                        opacity: this.state.exporting ? 0.5 : 1,
                    }}
                    title={I18n.t('Export raw data as CSV')}
                    onClick={() => {
                        if (this.state.exporting) {
                            return;
                        }
                        if (this.props.config.l.length === 1) {
                            this.exportData();
                        } else {
                            this.setState({ showExportDataDialog: true });
                        }
                    }}
                />
            );
        }
        return null;
    }

    renderLegendDialog(): React.JSX.Element | null {
        if (this.props.config.legend !== 'dialog') {
            return null;
        }
        const colors: string[] = [];
        if (
            this.state.showLegendDialog &&
            this.echartsReact &&
            typeof this.echartsReact.getEchartsInstance === 'function'
        ) {
            const chartInstance = this.echartsReact.getEchartsInstance();
            chartInstance
                // @ts-expect-error we need this data
                .getModel()
                .getSeries()
                .forEach((s: any): void => {
                    colors[s.seriesIndex as number] = chartInstance.getVisual(
                        { seriesIndex: s.seriesIndex },
                        'color',
                    ) as string;
                });
        }

        // Lines with `hideInLegend` are not in the dialog, so "select all" must not switch them off either
        const selectableIds = this.props.config.l.filter(line => !line?.hideInLegend).map(line => line?.id);

        return (
            <>
                <Fab
                    size="small"
                    color="default"
                    sx={overlayButtonSx}
                    style={{ ...styles.legendButton, left: (this.option?.grid as GridOption)?.left || 0 }}
                    title={I18n.t('Select lines')}
                    onClick={() => this.setState({ showLegendDialog: true })}
                >
                    <IconMenu />
                </Fab>
                {this.state.showLegendDialog ? (
                    <Dialog
                        open={!0}
                        onClose={() => this.setState({ showLegendDialog: false })}
                    >
                        <DialogTitle>{I18n.t('Select lines to show')}</DialogTitle>
                        <DialogContent>
                            <FormControlLabel
                                control={
                                    <Checkbox
                                        checked={!this.state.excluded.length}
                                        indeterminate={
                                            this.state.excluded.length &&
                                            this.state.excluded.length !== selectableIds.length
                                        }
                                        onChange={() => {
                                            const newExcluded = !this.state.excluded.length ? [...selectableIds] : [];
                                            this.setState({ excluded: newExcluded }, () =>
                                                // immediately apply visibility to chart
                                                this.applyLegendSelection(newExcluded),
                                            );
                                        }}
                                    />
                                }
                                label={
                                    this.state.excluded.length !== selectableIds.length
                                        ? I18n.t('Select all')
                                        : I18n.t('Unselect all')
                                }
                            />
                            <List dense>
                                {this.getLegendGroups(colors).map((group, i) => {
                                    const shown = !group.ids.find(id => this.state.excluded.includes(id));
                                    return (
                                        <ListItem
                                            key={i}
                                            disablePadding
                                        >
                                            <ListItemButton
                                                onClick={() => {
                                                    // All lines of a group are switched together
                                                    const excluded = this.state.excluded.filter(
                                                        id => !group.ids.includes(id),
                                                    );
                                                    if (shown) {
                                                        excluded.push(...group.ids);
                                                    }
                                                    this.setState({ excluded }, () =>
                                                        // immediately apply visibility to chart
                                                        this.applyLegendSelection(excluded),
                                                    );
                                                }}
                                            >
                                                <ListItemIcon style={styles.lineCheckbox}>
                                                    <Checkbox
                                                        edge="start"
                                                        tabIndex={-1}
                                                        disableRipple
                                                        checked={shown}
                                                    />
                                                </ListItemIcon>
                                                <LineSvg style={{ color: group.color, marginRight: 8 }} />
                                                <ListItemText
                                                    primary={group.name || group.ids.join(', ')}
                                                    secondary={group.name ? group.ids.join(', ') : null}
                                                    slotProps={{ secondary: { style: styles.lineId } }}
                                                />
                                            </ListItemButton>
                                        </ListItem>
                                    );
                                })}
                            </List>
                        </DialogContent>
                        <DialogActions>
                            <Button
                                variant="contained"
                                color="grey"
                                onClick={() => this.setState({ showLegendDialog: false })}
                                startIcon={<IconClose />}
                            >
                                {I18n.t('Close')}
                            </Button>
                        </DialogActions>
                    </Dialog>
                ) : null}
            </>
        );
    }

    /**
     * Lines that carry the same name are shown as a single entry in the legend of the chart, because
     * echarts selects the series by name. So the legend dialog must group them into one row too,
     * otherwise the user would toggle one of them and both would disappear.
     *
     * @param colors the colors the chart really uses, by series index
     */
    getLegendGroups(colors: string[]): { name: string; ids: string[]; color: string }[] {
        const groups: { name: string; ids: string[]; color: string }[] = [];

        this.props.config.l.forEach((line, i) => {
            if (line?.hideInLegend) {
                // The line is drawn, but it must not be switchable
                return;
            }
            const group = line?.name ? groups.find(item => item.name === line.name) : null;
            if (group) {
                group.ids.push(line.id);
            } else {
                groups.push({ name: line?.name, ids: [line?.id], color: line?.color || colors[i] });
            }
        });

        return groups;
    }

    /**
     * Apply the selection of the legend dialog to the chart without waiting for the next update
     *
     * @param excluded IDs of the lines that must be hidden
     */
    applyLegendSelection(excluded: string[]): void {
        if (!this.echartsReact || typeof this.echartsReact.getEchartsInstance !== 'function') {
            return;
        }
        const selected: Record<string, boolean> = {};
        // Several lines can share a name. Such a name is only shown if none of them is excluded
        this.props.config.l.forEach(l => {
            selected[l.name] = selected[l.name] !== false && !excluded.includes(l.id);
        });

        try {
            this.echartsReact.getEchartsInstance().setOption({ legend: { selected } });
        } catch {
            console.error('Cannot apply legend selection');
        }
    }

    renderExportDataDialog(): React.JSX.Element | null {
        if (this.state.showExportDataDialog) {
            return (
                <Dialog
                    open={!0}
                    onClose={() => this.setState({ showExportDataDialog: false })}
                >
                    <DialogTitle>{I18n.t('Select lines for export')}</DialogTitle>
                    <DialogContent>
                        <FormControl
                            fullWidth
                            variant="standard"
                        >
                            <InputLabel>{I18n.t('Time format')}</InputLabel>
                            <Select
                                value={this.state.timeFormat}
                                onChange={e => {
                                    window.localStorage.setItem('Chart.timeFormat', e.target.value);
                                    this.setState({ timeFormat: e.target.value });
                                }}
                            >
                                <MenuItem value="iso">ISO</MenuItem>
                                <MenuItem value="locale">{I18n.t('Browser format')}</MenuItem>
                                <MenuItem value="ts">{I18n.t('Time stamp in milliseconds')}</MenuItem>
                            </Select>
                        </FormControl>
                        <FormControl
                            fullWidth
                            variant="standard"
                        >
                            <InputLabel>{I18n.t('Column header')}</InputLabel>
                            <Select
                                value={this.state.headerFormat}
                                onChange={e => {
                                    const headerFormat = e.target.value as 'id' | 'name' | 'both';
                                    window.localStorage.setItem('Chart.csvHeader', headerFormat);
                                    this.setState({ headerFormat });
                                }}
                            >
                                <MenuItem value="id">{I18n.t('Object ID')}</MenuItem>
                                <MenuItem value="name">{I18n.t('Line name')}</MenuItem>
                                <MenuItem value="both">{I18n.t('Name and ID')}</MenuItem>
                            </Select>
                        </FormControl>
                        <FormControlLabel
                            control={
                                <Checkbox
                                    checked={!this.state.excluded.length}
                                    indeterminate={
                                        this.state.excluded.length &&
                                        this.state.excluded.length !== this.props.config.l.length
                                    }
                                    onChange={() => {
                                        if (!this.state.excluded.length) {
                                            this.setState({ excluded: this.props.config.l.map(line => line.id) });
                                        } else {
                                            this.setState({ excluded: [] });
                                        }
                                    }}
                                />
                            }
                            label={
                                this.state.excluded.length !== this.props.config.l.length
                                    ? I18n.t('Select all')
                                    : I18n.t('Unselect all')
                            }
                        />
                        <List dense>
                            {this.props.config.l.map((line, i) => (
                                <ListItem
                                    key={i}
                                    disablePadding
                                >
                                    <ListItemButton
                                        onClick={() => {
                                            const excluded = [...this.state.excluded];
                                            const pos = excluded.indexOf(line.id);
                                            if (pos === -1) {
                                                excluded.push(line.id);
                                            } else {
                                                excluded.splice(pos, 1);
                                            }
                                            this.setState({ excluded });
                                        }}
                                    >
                                        <ListItemIcon style={styles.lineCheckbox}>
                                            <Checkbox
                                                edge="start"
                                                tabIndex={-1}
                                                disableRipple
                                                checked={!this.state.excluded.includes(line?.id)}
                                            />
                                        </ListItemIcon>
                                        <ListItemText
                                            primary={line?.name || line?.id}
                                            secondary={line?.name ? line?.id : null}
                                            slotProps={{ secondary: { style: styles.lineId } }}
                                        />
                                    </ListItemButton>
                                </ListItem>
                            ))}
                        </List>
                    </DialogContent>
                    <DialogActions>
                        <Button
                            variant="contained"
                            color="primary"
                            disabled={this.state.excluded.length === this.props.config.l.length}
                            startIcon={<IconCheck />}
                            onClick={() => {
                                this.setState({ showExportDataDialog: false });
                                this.exportData();
                            }}
                        >
                            {I18n.t('Export')}
                        </Button>
                        <Button
                            variant="contained"
                            color="grey"
                            onClick={() => this.setState({ showExportDataDialog: false })}
                            startIcon={<IconClose />}
                        >
                            {I18n.t('Cancel')}
                        </Button>
                    </DialogActions>
                </Dialog>
            );
        }

        return null;
    }

    renderDevCopyButton(): React.JSX.Element | null {
        if (window.location.port === '3000') {
            return (
                <IconCopy
                    color="default"
                    style={{ ...styles.copyButton, top: this.getButtonTop('copy') }}
                    title="Copy option to clipboard"
                    onClick={() => Utils.copyToClipboard(JSON.stringify(this.option, null, 2))}
                />
            );
        }

        return null;
    }

    render(): React.JSX.Element {
        if (!this.divRef.current) {
            setTimeout(() => this.forceUpdate(), 10);
        }

        const borderWidth =
            this.props.config.noBorder !== 'noborder'
                ? parseFloat(this.props.config.border_width as unknown as string) || 0
                : 0;
        const borderPadding = parseFloat(this.props.config.border_padding as unknown as string) || 0;

        const chart = this.state.chartHeight !== null ? this.renderChart() : null;

        if (!chart) {
            this.zrIobInstalled = false;
        }

        // Focusable only for the arrow keys. A click does not draw a focus ring, the Tab key does
        const stepButtons = this.hasStepButtons();

        return (
            <div
                ref={this.divRef}
                tabIndex={stepButtons ? 0 : undefined}
                onKeyDown={stepButtons ? this.onKeyDown : undefined}
                onPointerDownCapture={stepButtons ? this.onPointerDownCapture : undefined}
                style={{
                    ...styles.chart,
                    borderWidth,
                    width:
                        borderWidth || borderPadding
                            ? `calc(100% - ${(borderWidth + borderPadding) * 2 + 1}px)`
                            : '100%',
                    height:
                        borderWidth || borderPadding ? `calc(100% - ${(borderWidth + borderPadding) * 2}px)` : '100%',
                    background: this.props.config.noBackground
                        ? undefined
                        : this.getThemedConfig().window_bg || undefined,
                    borderColor:
                        this.props.config.noBorder !== 'noborder'
                            ? this.getThemedConfig().border_color || undefined
                            : undefined,
                    borderStyle:
                        this.props.config.noBorder !== 'noborder' && borderWidth
                            ? this.props.config.border_style || 'solid'
                            : 'hidden',
                    padding: borderPadding || 0,
                }}
            >
                {this.renderRangeSelector()}
                {chart}
                {this.renderStepButtons()}
                {this.renderSaveImageButton()}
                {this.renderExportDataDialog()}
                {this.renderExportDataButton()}
                {this.renderResetButton()}
                {this.renderDevCopyButton()}
                {this.option ? this.renderLegendDialog() : null}
            </div>
        );
    }
}

export default withWidth()(ChartView);
