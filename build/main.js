"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
/**
 *
 *      ioBroker echarts Adapter
 *
 *      (c) 2020-2026 bluefox <dogafox@gmail.com>
 *
 *      MIT License
 *
 */
const node_fs_1 = require("node:fs");
const node_child_process_1 = require("node:child_process");
const node_path_1 = require("node:path");
const node_module_1 = require("node:module");
// Default import: with esModuleInterop a `* as` namespace is not callable, and ChartOption
// expects the callable moment factory.
const moment_1 = __importDefault(require("moment"));
require("moment/locale/en-gb");
require("moment/locale/es");
require("moment/locale/fr");
require("moment/locale/pl");
require("moment/locale/pt");
require("moment/locale/it");
require("moment/locale/nl");
require("moment/locale/ru");
require("moment/locale/zh-cn");
require("moment/locale/de");
const echarts_1 = require("echarts");
const adapter_core_1 = require("@iobroker/adapter-core");
const ChartModel_1 = __importDefault(require("./lib/ChartModel"));
const ChartOption_1 = __importDefault(require("./lib/ChartOption"));
const socketSimulator_1 = require("./lib/socketSimulator");
const help_1 = require("./lib/help");
const picture_1 = require("./lib/picture");
const presetFolders_1 = require("./lib/presetFolders");
const stateUsages_1 = require("./lib/stateUsages");
// let echartsInit:
//     | ((canvas: HTMLElement | null, theme?: string | object | null, opts?: EChartsInitOpts) => EChartsType)
//     | undefined;
// undefined = not yet attempted, null = attempted but failed, value = loaded successfully
let createCanvas;
let CanvasClass;
// echarts measures the texts with a canvas of the `document`. Since version 31 jsdom supports only the module
// `@napi-rs/canvas` and complains about every measurement without it, so echarts gets the module `canvas` directly.
// Without the module echarts estimates the width.
(0, echarts_1.setPlatformAPI)({
    createCanvas: () => (createCanvas ? createCanvas(1, 1) : null),
});
let JsDomClass;
// undefined = not yet attempted, null = attempted but failed
let measureContext;
/**
 * A 1x1 canvas that is used only to measure texts. It is created once and kept.
 *
 * Returns `null` if the optional `canvas` module is not available on this system. It may be loaded
 * later, so that case is not remembered.
 */
function getMeasureContext() {
    if (measureContext !== undefined) {
        return measureContext;
    }
    if (!createCanvas) {
        return null;
    }
    try {
        measureContext = createCanvas(1, 1).getContext('2d');
    }
    catch {
        measureContext = null;
    }
    return measureContext;
}
/**
 * Width of a text in pixels. `ChartOption` needs it to reserve the place for the axis labels.
 *
 * In the browser the text is measured with the canvas of the page. Here the optional `canvas` module
 * can do the same, and it is normally loaded at startup. If it is missing - the adapter then renders
 * SVG only - the rough estimation below has to do it. That estimation assumes about 1.33 * fontSize
 * per character, roughly twice the real average, and made the charts too narrow.
 *
 * @param text text to measure
 * @param fontSize font size in pixels, 12 if not given
 */
function calcTextWidth(text, fontSize) {
    const size = parseFloat(fontSize) || 12;
    const context = getMeasureContext();
    if (context) {
        try {
            // The same family echarts uses by default, so the measured text matches the drawn one
            context.font = `${size}px sans-serif`;
            const width = context.measureText(text).width;
            if (width > 0) {
                return Math.ceil(width);
            }
        }
        catch {
            // The canvas cannot measure on this system, use the estimation below
        }
    }
    // try to simulate
    return Math.ceil((text.length * size) / 0.75);
}
class EchartsAdapter extends adapter_core_1.Adapter {
    __lastMessageTime = 0;
    __lastMessageText = '';
    cachedSnapshots = {};
    socketSimulator = null;
    /** The presets and folders of this instance, read once for getStateUsages and kept until an object changes */
    presetObjects = null;
    /** The usages of all presets by language, built on the first request after the presets were read */
    stateUsages = new Map();
    /** Counts the changes of the objects of this instance, so a read that a change overtook is not kept */
    presetGeneration = 0;
    /** The objects of this instance are subscribed: only then the presets may be kept */
    presetsWatched = false;
    foldersTimer;
    constructor(options = {}) {
        super({
            ...options,
            name: 'echarts',
        });
        this.on('ready', () => this.main());
        this.on('message', obj => {
            if (obj?.command === 'help') {
                // a description of the messages for AI agents and scripts
                if (obj.callback) {
                    this.sendTo(obj.from, obj.command, { help: help_1.HELP, commands: help_1.COMMANDS }, obj.callback);
                }
            }
            else if (obj?.command === 'getStateUsages') {
                // admin asks where the charts use states (common.supportedMessages.stateUsages): without ids for
                // all of them whenever its object browser opens, so the answer comes from a cache
                if (obj.callback) {
                    void this.getStateUsages(obj.message).then(answer => this.sendTo(obj.from, obj.command, answer, obj.callback));
                }
            }
            else if (obj?.command === 'send') {
                this.processMessage(obj);
            }
        });
        this.on('objectChange', id => {
            // a preset or a folder of this instance was created, changed, moved or deleted
            if (id?.startsWith(`${this.namespace}.`)) {
                this.presetGeneration++;
                this.presetObjects = null;
                this.stateUsages.clear();
                // the editor moves the presets of a renamed folder one by one, so wait until it is done
                this.clearTimeout(this.foldersTimer);
                this.foldersTimer = this.setTimeout(() => this.syncPresetFolders(), 3000);
            }
        });
    }
    /** Every folder of the presets gets an object, and the ones created here are deleted with their last preset */
    async syncPresetFolders() {
        try {
            const { presets, folders } = await this.readPresetObjects();
            const { create, remove } = (0, presetFolders_1.planPresetFolders)(presets, folders, this.namespace);
            for (const id of create) {
                await this.setForeignObjectNotExistsAsync(id, {
                    type: 'folder',
                    common: { name: id.split('.').pop() },
                    native: { presetFolder: true },
                });
            }
            for (const id of remove) {
                await this.delForeignObjectAsync(id);
            }
        }
        catch (e) {
            this.log.warn(`Cannot update the folders of the presets: ${e}`);
        }
    }
    /** Reads the presets (objects of type chart) and the folder objects of this instance */
    async readPresetObjects() {
        const [presets, folders] = await Promise.all([
            this.getForeignObjectsAsync(`${this.namespace}.*`, 'chart'),
            this.getForeignObjectsAsync(`${this.namespace}.*`, 'folder'),
        ]);
        return {
            presets: Object.values(presets || {}),
            folders: Object.values(folders || {}),
        };
    }
    /**
     * Where the presets of this instance use states: the answer to `getStateUsages` (`StateUsagesAnswer` of
     * js-controller). The presets are read once and the list is built once per language; both are kept until an
     * object of this instance changes.
     *
     * @param request `{ids?, lang?}`: only the usages of these IDs, the texts in this language
     */
    async getStateUsages(request) {
        const { ids, lang } = (request && typeof request === 'object' ? request : {});
        const language = (typeof lang === 'string' && lang ? lang : 'en');
        const wanted = Array.isArray(ids) ? ids.filter((id) => typeof id === 'string' && !!id) : [];
        let usages = this.stateUsages.get(language);
        if (!usages) {
            const generation = this.presetGeneration;
            const reading = this.presetObjects ?? this.readPresetObjects();
            if (this.presetsWatched) {
                this.presetObjects = reading;
            }
            try {
                const { presets, folders } = await reading;
                usages = (0, stateUsages_1.collectChartUsages)({ presets, folders, namespace: this.namespace, lang: language });
            }
            catch (e) {
                if (this.presetObjects === reading) {
                    this.presetObjects = null;
                }
                return { version: 1, usages: [], error: `Cannot read the presets: ${e}` };
            }
            // a change of a preset while it was read: the next request reads again
            if (this.presetsWatched && generation === this.presetGeneration) {
                this.stateUsages.set(language, usages);
            }
        }
        return { version: 1, usages: (0, stateUsages_1.filterStateUsages)(usages, wanted) };
    }
    // Todo: queue requests as  global.window is "global"
    async renderImage(options) {
        if (JsDomClass === undefined) {
            try {
                JsDomClass = (await import('jsdom')).JSDOM;
                this.socketSimulator ||= (0, socketSimulator_1.getSocket)(this);
            }
            catch (e) {
                JsDomClass = null;
                this.log.error(`Cannot load jsdom module: ${e}`);
            }
        }
        if (!JsDomClass) {
            throw new Error('Cannot render chart: jsdom module is not available on this system');
        }
        const needsCanvas = options.renderer && options.renderer !== 'svg';
        if (needsCanvas) {
            if (createCanvas === undefined) {
                try {
                    const canvasModule = await import('canvas');
                    createCanvas = canvasModule.createCanvas;
                    CanvasClass = canvasModule.Canvas;
                }
                catch {
                    createCanvas = null;
                    CanvasClass = null;
                }
            }
            if (!createCanvas) {
                throw new Error(`Cannot render as "${options.renderer}": canvas module is not available on this system. ` +
                    'Only SVG rendering is supported. ' +
                    'To fix: cd /opt/iobroker/node_modules/canvas && sudo -u iobroker npm install --omit=dev --build-from-source');
            }
        }
        // ChartModel only logs an unknown preset and never calls back, so the caller would wait for its timeout
        if (typeof options.preset === 'string') {
            const presetId = options.preset.startsWith('echarts.') || options.preset.startsWith('flot.')
                ? options.preset
                : `echarts.0.${options.preset}`;
            const presetObj = await this.getForeignObjectAsync(presetId);
            if (!presetObj?.native?.data || presetObj.type !== 'chart') {
                throw new Error(`Unknown preset "${presetId}": there is no object of type chart with this ID`);
            }
        }
        return new Promise((resolve, reject) => {
            options.width = parseFloat(options.width) || 1024;
            options.height = parseFloat(options.height) || 300;
            const chartData = new ChartModel_1.default(this.socketSimulator, options.preset, { serverSide: true });
            chartData.onError(err => this.log.error(err.toString()));
            chartData.onUpdate((seriesData, actualValues, barCategories) => {
                const theme = options.theme || options.themeType || 'light';
                // All locales are imported above, but without this the dates stay English
                moment_1.default.locale(chartData.getConfig().lang || 'en');
                const chartOption = new ChartOption_1.default(moment_1.default, theme, calcTextWidth);
                // The actual values must be given to the legend, else `legActual` shows no value
                const option = chartOption.getOption(seriesData, chartData.getConfig(), actualValues, barCategories);
                const { window } = new JsDomClass();
                global.window = window;
                try {
                    global.navigator = window.navigator;
                }
                catch {
                    // ignore
                }
                global.document = window.document;
                let chart;
                let canvas;
                let root;
                if (options.renderer && options.renderer !== 'svg') {
                    // A PDF needs a PDF canvas: toBuffer('application/pdf') of an image canvas throws
                    canvas = createCanvas(options.width, options.height, options.renderer === 'pdf' ? 'pdf' : undefined);
                    canvas.width = options.width;
                    canvas.height = options.height;
                    chart = (0, echarts_1.init)(canvas);
                    if (options.background) {
                        option.backgroundColor = options.background;
                    }
                }
                else {
                    root = global.document.createElement('div');
                    root.style.cssText = `width: ${options.width}px; height: ${options.height}px;${options.background
                        ? ` background: ${options.background}`
                        : theme === 'dark'
                            ? ' background: #000;'
                            : ''}`;
                    chart = (0, echarts_1.init)(root, undefined, { renderer: 'svg' });
                }
                // For SVG rendering there is no canvas at all, so only require what the
                // selected renderer actually needs. A `throw` here would escape the promise
                // executor (this callback runs asynchronously), leaving the caller hanging
                // until its own timeout - therefore reject explicitly.
                if (needsCanvas) {
                    if (!canvas || !CanvasClass) {
                        reject(new Error('Cannot create canvas'));
                        return;
                    }
                }
                else if (!root) {
                    reject(new Error('No root'));
                    return;
                }
                // A throw would escape the promise executor as well (e.g. a failing toBuffer or fileOnDisk)
                try {
                    chart.setOption(option);
                    let data;
                    switch (options.renderer || '') {
                        case 'png': {
                            data = `data:image/png;base64,${canvas
                                .toBuffer('image/png', {
                                compressionLevel: options.compressionLevel || 3,
                                filters: options.filters || CanvasClass.PNG_FILTER_NONE,
                            })
                                .toString('base64')}`;
                            break;
                        }
                        case 'jpg': {
                            data = `data:image/jpeg;base64,${canvas
                                .toBuffer('image/jpeg', {
                                quality: options.quality || 0.8,
                            })
                                .toString('base64')}`;
                            break;
                        }
                        case 'pdf': {
                            data = `data:application/pdf;base64,${canvas
                                .toBuffer('application/pdf', {
                                title: options.title || 'ioBroker Chart',
                                creationDate: new Date(),
                            })
                                .toString('base64')}`;
                            break;
                        }
                        case '':
                        case 'svg': {
                            const svg = root.querySelector('svg').outerHTML;
                            data = `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
                            break;
                        }
                        default:
                            reject(new Error('Unsupported format'));
                            return;
                    }
                    chart?.dispose();
                    if (options.fileOnDisk) {
                        (0, node_fs_1.writeFileSync)(options.fileOnDisk, Buffer.from(data.split(',')[1], 'base64'));
                    }
                    if (options.fileName) {
                        this.writeFile(this.namespace, options.fileName, Buffer.from(data.split(',')[1], 'base64'), err => (err ? reject(err) : resolve(data)));
                    }
                    else {
                        resolve(data);
                    }
                }
                catch (e) {
                    if (!chart.isDisposed()) {
                        chart.dispose();
                    }
                    reject(e);
                }
            });
        });
    }
    async tryRebuildCanvas() {
        let canvasDir;
        try {
            const req = (0, node_module_1.createRequire)(__filename);
            canvasDir = (0, node_path_1.dirname)(req.resolve('canvas/package.json'));
        }
        catch {
            this.log.warn('Cannot locate canvas package directory — rebuild skipped');
            return false;
        }
        this.log.info(`Rebuilding canvas from source in ${canvasDir} (this may take a few minutes)...`);
        return new Promise(resolve => {
            const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
            const child = (0, node_child_process_1.spawn)(npm, ['install', '--omit=dev', '--build-from-source'], {
                cwd: canvasDir,
                stdio: ['ignore', 'pipe', 'pipe'],
            });
            child.stdout?.on('data', (data) => {
                for (const line of data.toString().split('\n')) {
                    if (line.trim()) {
                        this.log.debug(`canvas rebuild: ${line.trim()}`);
                    }
                }
            });
            child.stderr?.on('data', (data) => {
                for (const line of data.toString().split('\n')) {
                    if (line.trim()) {
                        this.log.debug(`canvas rebuild: ${line.trim()}`);
                    }
                }
            });
            child.on('close', code => {
                if (code === 0) {
                    this.log.info('canvas rebuilt successfully');
                    resolve(true);
                }
                else {
                    this.log.warn(`canvas rebuild failed with exit code ${code}`);
                    resolve(false);
                }
            });
            child.on('error', err => {
                this.log.warn(`canvas rebuild error: ${err.message}`);
                resolve(false);
            });
        });
    }
    async fixSystemObject() {
        const obj = await this.getForeignObjectAsync('_design/system');
        if (obj?.views && !obj.views.chart) {
            obj.views.chart = {
                map: `function(doc) { if (doc.type === 'chart') emit(doc._id, doc) }`,
            };
            await this.setForeignObjectAsync(obj._id, obj);
            return true;
        }
        return false;
    }
    processMessage(obj) {
        if (!obj?.message) {
            return;
        }
        // filter out the double messages
        const json = JSON.stringify(obj.message);
        if (this.__lastMessageTime && this.__lastMessageText === json && Date.now() - this.__lastMessageTime < 300) {
            return this.log.debug(`Filter out double message [first was for ${Date.now() - this.__lastMessageTime}ms]: ${json}`);
        }
        this.__lastMessageTime = Date.now();
        this.__lastMessageText = json;
        const message = obj.message;
        if (!message?.preset) {
            this.log.error('Please define settings: {"preset": "echarts.0.XXX", width: 500, height: 200, renderer: "png/svg"}');
            if (obj.callback) {
                this.sendTo(obj.from, 'send', {
                    error: 'Please define settings: {"preset": "echarts.0.XXX", width: 500, height: 200, renderer: "svg/png"}',
                }, obj.callback);
            }
        }
        else {
            // delete cached snapshots
            Object.keys(this.cachedSnapshots).forEach(preset => {
                if (this.cachedSnapshots[preset].ts < Date.now()) {
                    delete this.cachedSnapshots[preset];
                }
            });
            if (message.cache &&
                !message.forceRefresh &&
                this.cachedSnapshots[message.preset] &&
                this.cachedSnapshots[message.preset].ts >= Date.now()) {
                if (obj.callback) {
                    const cached = this.cachedSnapshots[message.preset];
                    // a kept picture was not stored again with this fileName: no file in the answer
                    this.sendTo(obj.from, 'send', cached.data
                        ? { ...(0, picture_1.pictureAnswer)(cached.data, this.namespace), error: cached.error }
                        : { data: cached.data, error: cached.error }, obj.callback);
                }
            }
            else {
                this.renderImage(message)
                    .then(data => {
                    if (message.cache) {
                        if (!this.cachedSnapshots[message.preset]) {
                            this.cachedSnapshots[message.preset] = {
                                ts: Date.now() + message.cache * 1000,
                                data,
                                error: null,
                            };
                        }
                        else {
                            this.cachedSnapshots[message.preset].ts = Date.now() + message.cache * 1000;
                            this.cachedSnapshots[message.preset].data = data;
                            this.cachedSnapshots[message.preset].error = null;
                        }
                    }
                    if (obj.callback) {
                        this.sendTo(obj.from, 'send', (0, picture_1.pictureAnswer)(data, this.namespace, message.fileName), obj.callback);
                    }
                })
                    .catch(err => {
                    // An Error object would arrive as {} at the caller
                    const error = err instanceof Error ? err.message : String(err);
                    if (message.cache) {
                        if (!this.cachedSnapshots[message.preset]) {
                            this.cachedSnapshots[message.preset] = {
                                ts: Date.now() + message.cache * 1000,
                                data: null,
                                error,
                            };
                        }
                        else {
                            this.cachedSnapshots[message.preset].ts = Date.now() + message.cache * 1000;
                            this.cachedSnapshots[message.preset].data = null;
                            this.cachedSnapshots[message.preset].error = error;
                        }
                    }
                    if (obj.callback) {
                        this.sendTo(obj.from, 'send', { error }, obj.callback);
                    }
                });
            }
        }
    }
    async main() {
        // the presets and folders: getStateUsages keeps them until one of them changes
        try {
            await this.subscribeObjectsAsync('*');
            this.presetsWatched = true;
        }
        catch (e) {
            this.log.warn(`Cannot subscribe the presets: ${e}`);
        }
        await this.syncPresetFolders();
        // fix _design/chart
        let designObject = await this.getForeignObjectAsync('_design/chart');
        const _obj = JSON.parse((0, node_fs_1.readFileSync)(`${__dirname}/../io-package.json`).toString('utf8')).objects.find((ob) => ob._id === '_design/chart');
        // Set the system language for moment
        const systemConfig = await this.getForeignObjectAsync('system.config');
        if (systemConfig?.common?.language) {
            moment_1.default.locale(systemConfig.common.language);
        }
        if (!designObject || (_obj && JSON.stringify(designObject.views) !== JSON.stringify(_obj.views))) {
            designObject = { language: 'javascript' };
            designObject.views = _obj?.views
                ? _obj.views
                : { chart: { map: `function(doc) { if (doc.type === 'chart') emit(doc._id, doc); }` } };
            await this.setForeignObjectAsync('_design/chart', designObject);
        }
        // fix _design/system
        const systemDesign = await this.getForeignObjectAsync('_design/system');
        if (systemDesign?.views && !systemDesign.views.chart) {
            systemDesign.views.chart = {
                map: "function(doc) { if (doc.type === 'chart') emit(doc._id, doc); }",
            };
            await this.setForeignObjectAsync('_design/system', systemDesign);
        }
        // enabled mode daemon and message box
        const adapterInstance = await this.getForeignObjectAsync(`system.adapter.${this.namespace}`);
        if (adapterInstance?.common &&
            (adapterInstance.common.mode !== 'daemon' || !adapterInstance.common.messagebox)) {
            adapterInstance.common.mode = 'daemon';
            adapterInstance.common.messagebox = true;
            await this.setForeignObjectAsync(adapterInstance._id, adapterInstance);
        }
        if (await this.fixSystemObject()) {
            this.log.debug('Added chart view to system object');
        }
        // Pre-load rendering modules so issues are visible in the log at startup
        try {
            JsDomClass = (await import('jsdom')).JSDOM;
            this.socketSimulator = (0, socketSimulator_1.getSocket)(this);
        }
        catch (e) {
            JsDomClass = null;
            this.log.error(`Cannot load jsdom module: ${e}. Chart rendering will not be available.`);
        }
        try {
            const canvasModule = await import('canvas');
            createCanvas = canvasModule.createCanvas;
            CanvasClass = canvasModule.Canvas;
        }
        catch (e) {
            this.log.warn(`Canvas module failed to load: ${e}. Trying to rebuild from source...`);
            const rebuilt = await this.tryRebuildCanvas();
            if (rebuilt) {
                // Clear require cache so the freshly built native binary is picked up
                for (const key of Object.keys(require.cache)) {
                    if (key.includes('/canvas/') || key.includes('\\canvas\\')) {
                        delete require.cache[key];
                    }
                }
                try {
                    const canvasModule = await import('canvas');
                    createCanvas = canvasModule.createCanvas;
                    CanvasClass = canvasModule.Canvas;
                    this.log.info('Canvas loaded successfully after rebuild. PNG/JPG/PDF rendering is available.');
                }
                catch (e2) {
                    createCanvas = null;
                    CanvasClass = null;
                    this.log.warn(`Canvas still failed after rebuild: ${e2}. Only SVG rendering is supported.`);
                }
            }
            else {
                createCanvas = null;
                CanvasClass = null;
                this.log.warn('PNG/JPG/PDF chart rendering is not available — only SVG is supported. ' +
                    'To fix manually: cd /opt/iobroker/node_modules/canvas && sudo -u iobroker npm install --omit=dev --build-from-source');
            }
        }
        /*renderImage({preset: 'Test', theme: 'dark', renderer: 'png', background: '#000000'})
            .then(data => {
                const base64 = Buffer.from(data.split(',')[1], 'base64');
                require('node:fs').writeFileSync('image.png', base64);
            });*/
    }
}
if (require.main !== module) {
    // Export the constructor in compact mode
    module.exports = (options) => new EchartsAdapter(options);
}
else {
    // otherwise start the instance directly
    (() => new EchartsAdapter())();
}
//# sourceMappingURL=main.js.map